import { HttpStatus } from '@nestjs/common';

export interface ErrorMapping {
  status: number;
  message: string;
}

/**
 * MySQL 驱动错误码 → HTTP 响应
 * 完整错误码见：https://dev.mysql.com/doc/mysql-errors/8.0/en/server-error-reference.html
 */
export const DB_ERROR_MAP: Record<string, ErrorMapping> = {
  ER_DUP_ENTRY: { status: HttpStatus.CONFLICT, message: '数据已存在，请勿重复提交' },
  ER_NO_REFERENCED_ROW_2: { status: HttpStatus.BAD_REQUEST, message: '关联的数据不存在' },
  ER_ROW_IS_REFERENCED_2: { status: HttpStatus.CONFLICT, message: '该数据仍被引用，无法删除' },
  ER_BAD_NULL_ERROR: { status: HttpStatus.BAD_REQUEST, message: '必填字段不能为空' },
  ER_DATA_TOO_LONG: { status: HttpStatus.BAD_REQUEST, message: '字段内容超出长度限制' },
  ER_TRUNCATED_WRONG_VALUE: { status: HttpStatus.BAD_REQUEST, message: '字段格式不正确' },
  ER_LOCK_DEADLOCK: { status: HttpStatus.SERVICE_UNAVAILABLE, message: '系统繁忙，请稍后重试' },
  ER_LOCK_WAIT_TIMEOUT: { status: HttpStatus.SERVICE_UNAVAILABLE, message: '系统繁忙，请稍后重试' },
  ECONNREFUSED: { status: HttpStatus.SERVICE_UNAVAILABLE, message: '数据库连接失败' },
  PROTOCOL_CONNECTION_LOST: { status: HttpStatus.SERVICE_UNAVAILABLE, message: '数据库连接中断' },
  ER_NO_DEFAULT_FOR_FIELD: { status: HttpStatus.BAD_REQUEST, message: '必填字段未提供' },
  ER_PARSE_ERROR: { status: HttpStatus.BAD_REQUEST, message: '请求参数格式不正确' },
};