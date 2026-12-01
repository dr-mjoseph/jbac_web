const mysql = require('../backend/node_modules/mysql2/promise');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'jbac-mysql-db-v3.cdeeuw0s2trf.ap-southeast-2.rds.amazonaws.com',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'biUt2TrZ9EZAqn6GXhiA',
  database: (process.env.DB_NAME && process.env.DB_NAME !== 'sys') ? process.env.DB_NAME : 'jbac_jbac',
  charset: 'utf8mb4'
};

(async () => {
  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    console.log('Connected to AWS RDS MySQL:', DB_CONFIG.database);

    const createSql = `
      CREATE TABLE IF NOT EXISTS \`christian_hospitals\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`owner_name\` VARCHAR(255) NOT NULL,
        \`qualification\` VARCHAR(255) NOT NULL,
        \`doctor_reg_number\` VARCHAR(150) NOT NULL,
        \`denomination_id\` INT NULL DEFAULT NULL,
        \`denomination\` VARCHAR(255) NOT NULL,
        \`hospital_name\` VARCHAR(255) NOT NULL,
        \`hospital_reg_number\` VARCHAR(150) NOT NULL,
        \`services_offered\` TEXT NOT NULL,
        \`specializations\` TEXT NOT NULL,
        \`total_beds\` INT NOT NULL DEFAULT 0,
        \`state_id\` INT NULL DEFAULT NULL,
        \`state_name\` VARCHAR(150) NOT NULL,
        \`district_id\` INT NULL DEFAULT NULL,
        \`district_name\` VARCHAR(150) NOT NULL,
        \`address\` TEXT NOT NULL,
        \`status\` VARCHAR(30) NOT NULL DEFAULT 'approved',
        \`d_in\` TINYINT NOT NULL DEFAULT 0,
        \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        INDEX \`idx_hospital_state\` (\`state_name\`),
        INDEX \`idx_hospital_district\` (\`district_name\`),
        INDEX \`idx_hospital_din\` (\`d_in\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await conn.query(createSql);
    console.log('Verified/Created table: christian_hospitals');

    const [cols] = await conn.query('SHOW COLUMNS FROM `christian_hospitals`');
    console.log('Columns:', cols.map(c => `${c.Field} (${c.Type})`).join(', '));
  } finally {
    await conn.end();
  }
})();
