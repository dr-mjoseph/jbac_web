const mysql = require('../backend/node_modules/mysql2/promise');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'jbac-mysql-db-v3.cdeeuw0s2trf.ap-southeast-2.rds.amazonaws.com',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'biUt2TrZ9EZAqn6GXhiA',
  database: (process.env.DB_NAME && process.env.DB_NAME !== 'sys') ? process.env.DB_NAME : 'jbac_jbac',
  charset: 'utf8mb4',
  connectTimeout: 20000
};

(async () => {
  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    console.log('Connected to AWS RDS MySQL:', DB_CONFIG.database);

    const [cols] = await conn.query('SHOW COLUMNS FROM `christian_hospitals`');
    const existing = new Set(cols.map(c => c.Field));

    // Make doctor_reg_number and hospital_reg_number optional (nullable)
    await conn.query('ALTER TABLE `christian_hospitals` MODIFY COLUMN `doctor_reg_number` VARCHAR(150) NULL DEFAULT NULL');
    await conn.query('ALTER TABLE `christian_hospitals` MODIFY COLUMN `hospital_reg_number` VARCHAR(150) NULL DEFAULT NULL');
    console.log('Made doctor_reg_number and hospital_reg_number nullable');

    const columnsToAdd = [
      { name: 'doctor_registered', sql: "ALTER TABLE `christian_hospitals` ADD COLUMN `doctor_registered` VARCHAR(10) NOT NULL DEFAULT 'YES' AFTER `qualification`" },
      { name: 'hospital_registered', sql: "ALTER TABLE `christian_hospitals` ADD COLUMN `hospital_registered` VARCHAR(10) NOT NULL DEFAULT 'YES' AFTER `hospital_name`" },
      { name: 'constituency_id', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `constituency_id` INT NULL DEFAULT NULL AFTER `district_name`' },
      { name: 'constituency_name', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `constituency_name` VARCHAR(150) NULL DEFAULT NULL AFTER `constituency_id`' },
      { name: 'mandal_id', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `mandal_id` INT NULL DEFAULT NULL AFTER `constituency_name`' },
      { name: 'mandal_name', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `mandal_name` VARCHAR(150) NULL DEFAULT NULL AFTER `mandal_id`' },
      { name: 'village_id', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `village_id` INT NULL DEFAULT NULL AFTER `mandal_name`' },
      { name: 'panchayat_name', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `panchayat_name` VARCHAR(150) NULL DEFAULT NULL AFTER `village_id`' },
      { name: 'location', sql: 'ALTER TABLE `christian_hospitals` ADD COLUMN `location` VARCHAR(500) NULL DEFAULT NULL AFTER `panchayat_name`' }
    ];

    for (const col of columnsToAdd) {
      if (!existing.has(col.name)) {
        await conn.query(col.sql);
        console.log('Added column:', col.name);
      } else {
        console.log('Column already exists:', col.name);
      }
    }

    const [updatedCols] = await conn.query('SHOW COLUMNS FROM `christian_hospitals`');
    console.log('Final columns:', updatedCols.map(c => c.Field).join(', '));
  } finally {
    await conn.end();
  }
})();
