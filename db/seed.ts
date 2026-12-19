import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL tidak ditemukan. Isi file .env terlebih dahulu.");
  }

  const pool = new Pool({ connectionString });
  try {
    const schemaPath = path.resolve(process.cwd(), "db/schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    await pool.query(schemaSql);

    await pool.query(
      "TRUNCATE task_labels, activity_logs, content_tasks, master_labels, users CASCADE"
    );

    await pool.query(
      `INSERT INTO users (id, name, email, role, is_active) VALUES
        ('usr-admin-1', 'Rayhan Admin', 'admin@kantor.id', 'ADMIN', TRUE),
        ('usr-mgr-1',   'Dina Manager', 'manager@kantor.id', 'MANAGER', TRUE)`
    );

    await pool.query(
      `INSERT INTO master_labels (id, name, color_hex, description) VALUES
        ('lbl-instagram',  'Instagram',  '#e11d48', 'Konten feed, reels, dan story Instagram'),
        ('lbl-tiktok',     'TikTok',     '#7c3aed', 'Konten video pendek vertikal TikTok'),
        ('lbl-linkedin',   'LinkedIn',   '#0891b2', 'Artikel profesional dan update perusahaan'),
        ('lbl-newsletter', 'Newsletter', '#16a34a', 'Buletin email bulanan pelanggan')`
    );

    await pool.query(
      `INSERT INTO content_tasks (id, title, status, assignee_name) VALUES
        ('tsk-101', 'Reels Promo Akhir Tahun',         'Dikerjakan',          'Budi Santoso'),
        ('tsk-102', 'Carousel Testimoni Pelanggan',    'Menunggu Disetujui',  'Siti Rahma'),
        ('tsk-103', 'Video Pendek Unboxing Produk',    'Revisi',              'Andi Pratama'),
        ('tsk-104', 'Artikel Thought Leadership Q3',   'Selesai',             'Siti Rahma')`
    );

    await pool.query(
      `INSERT INTO task_labels (task_id, label_id) VALUES
        ('tsk-101', 'lbl-instagram'),
        ('tsk-102', 'lbl-instagram'),
        ('tsk-103', 'lbl-tiktok'),
        ('tsk-104', 'lbl-linkedin')`
    );

    await pool.query(
      `INSERT INTO activity_logs (id, actor_id, action, module, payload) VALUES
        ('log-seed-001', 'usr-admin-1', 'SEED_INIT', 'MASTER_LABEL', $1::jsonb)`,
      [JSON.stringify({ message: "Sistem berhasil diinisialisasi dengan 4 kategori label standar." })]
    );

    console.log("Seed selesai: 2 users, 4 master_labels, 4 content_tasks, 4 task_labels, 1 activity_log.");
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
