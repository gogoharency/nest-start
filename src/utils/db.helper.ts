import { SelectQueryBuilder } from 'typeorm';

export const conditionUtils =(
  queryBuilder: any,
  obj: Record<string, unknown>,
) => {
  // 后面的.where会替换前面的.where
  // WHERE 1=1 AND ...
  Object.keys(obj).forEach((key) => {
    if (obj[key]) {
      queryBuilder.andWhere(`${key} = :${key}`, { [key]: obj[key] });
    }
  });
  return queryBuilder;
};

export const onWhere = (obj: Record<string, any>) => {
  let where: Record<string, any> = {};
  Object.keys(obj).forEach((key) => {
     where[key] = {}
    if (
      obj[key] &&
      typeof obj[key] === 'object' &&
      obj[key] !== null &&
      !Array.isArray(obj[key])
    ) {
      Object.keys(obj[key]).forEach((key1) => {
        if (obj[key][key1]) {
            where[key][key1] = obj[key][key1]
        }
      });
    } else if (obj[key]) {
      where[key] = obj[key];
    }
  });
  return where
};
