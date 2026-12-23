import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';

// 仅在显式指定已执行迁移的隔离测试库时写入测试数据。
describe.runIf(process.env.DB_NAME?.startsWith('user_test_'))('用户管理 HTTP', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  const prefix = randomUUID();
  const ids: number[] = [];
  const roles: number[] = [];

  beforeAll(async () => {
    const { AppModule } = await import('../src/app.module.js');
    const fixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = fixture.createNestApplication();
    await app.init();
    db = app.get(DataSource);
    for (const suffix of ['A', 'B', 'C']) {
      const name = prefix + suffix;
      const role = await db.query<{ insertId: number }>(
        "INSERT INTO roles (rolename, photo) VALUES (?, '')", [name],
      );
      roles.push(role.insertId);
      const user = await db.query<{ insertId: number }>(
        "INSERT INTO user (username, email, password, phone) VALUES (?, ?, '', '')", [name, name],
      );
      ids.push(user.insertId);
    }
    await db.query("INSERT INTO profile (user_id, gender, photo, address) VALUES (?, 0, '', '')", [ids[0]]);
    await db.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?), (?, ?), (?, ?)', [
      ids[0], roles[0], ids[0], roles[1], ids[1], roles[2],
    ]);
  });

  afterAll(async () => {
    try {
      if (ids.length) await db.query('DELETE FROM user WHERE id IN (?)', [ids]);
      if (roles.length) await db.query('DELETE FROM roles WHERE id IN (?)', [roles]);
    } finally {
      await app?.close();
    }
  });

  it('角色命中任一项，合并分页并保留全部角色', async () => {
    const response = await request(app.getHttpServer()).get('/user')
      .query({ username: prefix, roleIds: [roles[0], roles[2]].join(','), pageSize: 1 })
      .expect(200);
    expect(response.body.data).toEqual({
      page: 1, pageSize: 1, total: 2, rows: [{
        id: ids[0], username: prefix + 'A', gender: 0, address: '', photo: '',
        roles: [{ id: roles[0], rolename: prefix + 'A' }, { id: roles[1], rolename: prefix + 'B' }],
      }],
    });
    const result = await request(app.getHttpServer()).get('/user')
      .query({ roleIds: roles.join(','), page: 9, pageSize: 1 }).expect(200);
    expect(result.body.data).toMatchObject({ page: 2, total: 2, rows: [{ id: ids[1], gender: null }] });
  });

  it('区分性别零值和缺失资料，保留无角色用户', async () => {
    const api = request(app.getHttpServer());
    const all = await api.get('/user').query({ username: prefix }).expect(200);
    expect(all.body.data.rows[2]).toMatchObject({ roles: [], gender: null });
    const filtered = await api.get('/user').query({ username: prefix, gender: 0 }).expect(200);
    expect(filtered.body.data).toMatchObject({ total: 1, rows: [{ id: ids[0] }] });
  });

  it('返回字典和角色选项', async () => {
    const api = request(app.getHttpServer());
    const dict = await api.get('/dicts/user_gender').expect(200);
    expect(dict.body.data).toEqual([
      { label: '男', value: '1' }, { label: '女', value: '2' }, { label: '未知', value: '0' },
    ]);
    const options = await api.get('/roles/options').expect(200);
    expect(options.body.data).toContainEqual({ id: roles[0], rolename: prefix + 'A' });
  });

  it('拒绝非法查询和删除参数', async () => {
    const api = request(app.getHttpServer());
    const invalid = await api.get('/user?roleIds=1,x').expect(400).expect('Cache-Control', 'no-store');
    expect(invalid.body).toMatchObject({ code: 400, data: null });
    await api.get('/user?sort=password').expect(400);
    await api.delete('/user/0').expect(400);
  });

  it('组合查询按用户计数，重复角色不重复计数，通配符按字面匹配', async () => {
    const api = request(app.getHttpServer());
    const result = await api.get('/user').query({
      username: ' ' + prefix + ' ', gender: 0, roleIds: [roles[0], roles[0], roles[1]].join(','),
    }).expect(200).expect('Cache-Control', 'no-store');
    expect(result.body.data).toMatchObject({ total: 1, rows: [{ id: ids[0] }] });
    for (const suffix of ['%', '_']) {
      const empty = await api.get('/user').query({ username: prefix + suffix, page: 3 }).expect(200);
      expect(empty.body.data).toEqual({ rows: [], total: 0, page: 1, pageSize: 10 });
    }
  });

  it('并发删除只成功一次，软删除后不再返回该用户', async () => {
    const api = request(app.getHttpServer());
    const path = '/user/' + ids[0];
    const results = await Promise.all([api.delete(path), api.delete(path)]);
    expect(results.map(res => res.status).sort((a, b) => a - b)).toEqual([200, 404]);
    expect(results.find(res => res.status === 200)?.body.data).toEqual({ id: ids[0] });
    const list = await api.get('/user').query({ username: prefix, page: 2, pageSize: 2 }).expect(200);
    expect(list.body.data).toMatchObject({ total: 2, page: 1, rows: [{ id: ids[1] }, { id: ids[2] }] });
    const links = await db.query('SELECT role_id FROM user_roles WHERE user_id = ?', [ids[0]]);
    expect(links).toHaveLength(2);
    const profiles = await db.query('SELECT id FROM profile WHERE user_id = ?', [ids[0]]);
    expect(profiles).toHaveLength(1);
    const records = await db.query('SELECT id FROM user WHERE id = ? AND deleted_at IS NOT NULL', [ids[0]]);
    expect(records).toHaveLength(1);
  });

  it('新建用户，详情只返回表单字段，编辑时可替换角色和清空资料', async () => {
    const api = request(app.getHttpServer());
    const username = randomUUID();
    const form = { username, roleIds: roles.slice(0, 2), gender: 0, photo: '/a.png', address: '杭州' };
    const created = await api.post('/user').send({ ...form, username: ' ' + username + ' ' }).expect(201);
    const id: number = created.body.data.id;
    ids.push(id);
    expect(created.body.data).toEqual({ id });
    const path = '/user/' + id;
    const detail = await api.get(path).expect(200).expect('Cache-Control', 'no-store');
    expect(detail.body.data).toEqual({ ...form, id });
    const edited = { ...form, roleIds: roles.slice(1), gender: 2, photo: '', address: '' };
    await api.patch(path).send(edited).expect(200);
    expect((await api.get(path)).body.data).toEqual({ ...edited, id });
    const credentials = await db.query('SELECT password, email, phone FROM user WHERE id = ?', [id]);
    expect(credentials).toEqual([{ password: null, email: null, phone: null }]);
  });

  it('并发新增同名用户只允许一次，已删除用户名仍受保护', async () => {
    const api = request(app.getHttpServer());
    const form = { username: randomUUID(), roleIds: [roles[0]], gender: 1 };
    const responses = await Promise.all([api.post('/user').send(form), api.post('/user').send(form)]);
    for (const response of responses) {
      if (response.status === 201) ids.push(response.body.data.id);
    }
    expect(responses.map(r => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(responses.find(r => r.status === 409)?.body.message).toBe('用户名已存在');
    const path = '/user/' + responses.find(r => r.status === 201)?.body.data.id;
    await api.delete(path).expect(200);
    await api.post('/user').send(form).expect(409);
    await api.get(path).expect(404);
    await api.patch(path).send(form).expect(404);
  });

  it('拒绝非法角色、性别、越界字段及重复用户名，允许为历史用户补充资料', async () => {
    const api = request(app.getHttpServer());
    const path = '/user/' + ids[2];
    const before = (await api.get(path).expect(200)).body.data;
    const form = { username: randomUUID(), roleIds: [roles[1]], gender: 1 };
    for (const extra of [
      { password: 'invalid' }, { phone: 'invalid' }, { email: 'invalid' }, { deletedAt: null },
      { roleIds: [2147483647] }, { gender: 2147483647 }, { photo: '//invalid' },
    ]) {
      await api.patch(path).send({ ...form, ...extra }).expect(400);
    }
    await api.patch(path).send({ ...form, username: prefix + 'B' }).expect(409);
    expect((await api.get(path)).body.data).toEqual(before);
    await api.patch(path).send(form).expect(200);
    expect((await api.get(path)).body.data).toEqual({ ...form, id: ids[2], photo: '', address: '' });
    const credentials = await db.query('SELECT email, password, phone FROM user WHERE id = ?', [ids[2]]);
    expect(credentials).toEqual([{ email: prefix + 'C', password: '', phone: '' }]);
  });
});
