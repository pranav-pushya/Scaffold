require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: process.env.DB_NAME || 'scaffold_db' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 1. DASHBOARD STATS (Uses SQL View + Stored Function)
app.get('/api/dashboard/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const [rows] = await pool.query(
      'SELECT *, fn_calculate_readiness(?) AS readiness_score FROM vw_user_dashboard_stats WHERE user_id = ?',
      [userId, userId]
    );
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET ALL PROJECTS FOR A USER
app.get('/api/projects/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC',
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. ADD NEW PROJECT (INSERT)
app.post('/api/projects', async (req, res) => {
  try {
    const { user_id = 1, title, primary_tech, status = 'TODO', github_repo_url = '' } = req.body;
    const [result] = await pool.query(
      'INSERT INTO projects (user_id, title, primary_tech, status, github_repo_url) VALUES (?, ?, ?, ?, ?)',
      [user_id, title, primary_tech || 'React', status, github_repo_url]
    );
    res.status(201).json({ project_id: result.insertId, message: 'Project saved to MySQL' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. UPDATE PROJECT STATUS (Fires AFTER UPDATE Trigger -> project_audit_log)
app.patch('/api/projects/:projectId/status', async (req, res) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE projects SET status = ? WHERE project_id = ?', [status, req.params.projectId]);
    const [logs] = await pool.query(
      'SELECT * FROM project_audit_log WHERE project_id = ? ORDER BY changed_at DESC LIMIT 5',
      [req.params.projectId]
    );
    res.json({ message: 'Status updated and audit trigger fired', recent_audit_logs: logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. DELETE PROJECT
app.delete('/api/projects/:projectId', async (req, res) => {
  try {
    await pool.query('DELETE FROM projects WHERE project_id = ?', [req.params.projectId]);
    res.json({ message: 'Project deleted from MySQL' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. SAVE INTERVIEW SESSION (Calls Stored Procedure with Transaction & Exception Handling)
app.post('/api/interviews', async (req, res) => {
  try {
    const { user_id = 1, topic, difficulty = 'Medium', score } = req.body;
    await pool.query('CALL sp_add_interview_session(?, ?, ?, ?)', [
      user_id,
      topic,
      difficulty,
      Number(score)
    ]);
    res.status(201).json({ message: 'Interview session saved via Stored Procedure' });
  } catch (err) {
    // Returns SIGNAL SQLSTATE '45000' validation message from MySQL if score is invalid
    res.status(400).json({ error: err.sqlMessage || err.message });
  }
});

// 7. SAVE RESUME ATS SCORE
app.post('/api/resumes', async (req, res) => {
  try {
    const { user_id = 1, summary = '', ats_score } = req.body;
    const [result] = await pool.query(
      'INSERT INTO resumes (user_id, summary, ats_score) VALUES (?, ?, ?)',
      [user_id, summary, Number(ats_score)]
    );
    res.status(201).json({ resume_id: result.insertId, message: 'Resume ATS score saved' });
  } catch (err) {
    res.status(400).json({ error: err.sqlMessage || err.message });
  }
});

// 8. SAVE AI CHAT LOG
app.post('/api/ai-logs', async (req, res) => {
  try {
    const { user_id = 1, category = 'PROJECT_BUILD', prompt_text } = req.body;
    const [result] = await pool.query(
      'INSERT INTO ai_chat_logs (user_id, category, prompt_text) VALUES (?, ?, ?)',
      [user_id, category, prompt_text]
    );
    res.status(201).json({ chat_id: result.insertId, message: 'AI prompt logged' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. GET CURSOR SUMMARY FOR AI CHAT LOGS (Calls Cursor Stored Procedure)
app.get('/api/ai-summary/:userId', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.query('CALL sp_generate_ai_prompt_summary(?, @summary_out)', [req.params.userId]);
    const [rows] = await conn.query('SELECT @summary_out AS summary');
    res.json({ summary: rows[0].summary || '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 10. UPDATE USER THEME (Dark / Cyber / Light)
app.patch('/api/users/:userId/theme', async (req, res) => {
  try {
    const { active_theme } = req.body;
    await pool.query('UPDATE users SET active_theme = ? WHERE user_id = ?', [active_theme, req.params.userId]);
    res.json({ message: `Theme updated to ${active_theme}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Scaffold MySQL API running on http://localhost:${PORT}`);
});
