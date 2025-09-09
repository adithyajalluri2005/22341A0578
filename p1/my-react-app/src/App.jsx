// src/App.jsx
import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate, Link } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import {
  Container, Typography, TextField, Button, Grid, Paper,
  Box, Table, TableHead, TableRow, TableCell, TableBody,
  IconButton, Tooltip, Stack, Card, CardContent
} from "@mui/material";
import LaunchIcon from "@mui/icons-material/Launch";

/* -------------------- Local Storage Keys -------------------- */
const LINKS_KEY = "shortener_links_v2";
const LOGS_KEY = "shortener_logs_v2";

/* -------------------- Reusable Logging Function -------------------- */
const LOG_API_URL = "http://20.244.56.144/evaluation-service/logs";
const API_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiIyMjM0MWEwNTc4QGdtcml0LmVkdS5pbiIsImV4cCI6MTc1NzM5NTcwMCwiaWF0IjoxNzU3Mzk0ODAwLCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiZTcyOTJhZmMtMzhiNC00NTI2LWIyMGMtMWZjZTNjYTk0MDAxIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiaiBhZGl0aHlhIiwic3ViIjoiZTM5NDZhMDItMjc2Yi00YWY1LTljODMtOWI4ZmQ0ZWE4OWM4In0sImVtYWlsIjoiMjIzNDFhMDU3OEBnbXJpdC5lZHUuaW4iLCJuYW1lIjoiaiBhZGl0aHlhIiwicm9sbE5vIjoiMjIzNDFhMDU3OCIsImFjY2Vzc0NvZGUiOiJlZXRoTmUiLCJjbGllbnRJRCI6ImUzOTQ2YTAyLTI3NmItNGFmNS05YzgzLTliOGZkNGVhODljOCIsImNsaWVudFNlY3JldCI6IkNUVm14amFNQmVxbmZWblMifQ.SbiQrb84t7CQ6JbA4w4LKLtx_UVl-sRboQkHlZNsCLU"; // replace with your actual token

async function Log(stack, level, pkg, message) {
  try {
    const payload = { stack, level, package: pkg, message };
    await axios.post(LOG_API_URL, payload, {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_TOKEN}` },
    });
    console.log("Log sent:", payload);
  } catch (err) {
    console.error("Failed to send log:", err.message || err);
  }
}

/* -------------------- Local Logging (UI) -------------------- */
function logEvent(event) {
  const logEntry = { id: uuidv4(), timestamp: new Date().toISOString(), ...event };
  try {
    const existing = JSON.parse(localStorage.getItem(LOGS_KEY) || "[]");
    existing.unshift(logEntry);
    localStorage.setItem(LOGS_KEY, JSON.stringify(existing.slice(0, 1000)));
  } catch { console.error("Failed to log event"); }
}

/* -------------------- Utility Functions -------------------- */
function fetchLinks() { try { return JSON.parse(localStorage.getItem(LINKS_KEY) || "[]"); } catch { return []; } }
function storeLinks(data) { localStorage.setItem(LINKS_KEY, JSON.stringify(data)); }
function isUrlValid(url) { try { const u = new URL(url); return ["http:", "https:"].includes(u.protocol); } catch { return false; } }
function isShortcodeValid(code) { return /^[A-Za-z0-9_-]{4,20}$/.test(code); }
function createRandomShortcode(existing) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let code;
  do { code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(""); }
  while (existing.some(l => l.shortcode === code));
  return code;
}
function emptyRow() { return { url: "", validity: 30, shortcode: "" }; }

/* -------------------- App Component -------------------- */
export default function App() {
  return (
    <Router>
      <Container maxWidth="xl" sx={{ width: "100vw", minHeight: "100vh", py: 4 }}>
        <Typography variant="h3" align="center" gutterBottom sx={{ fontWeight: "bold" }}>
          Campus URL Shortener
        </Typography>
        <Stack direction="row" justifyContent="center" spacing={3} sx={{ mb: 4 }}>
          <Button component={Link} to="/" variant="contained" size="large">Shorten URLs</Button>
          <Button component={Link} to="/stats" variant="outlined" size="large">Statistics</Button>
        </Stack>
        <Routes>
          <Route path="/" element={<ShortenPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/:code" element={<Redirector />} />
        </Routes>
      </Container>
    </Router>
  );
}

/* -------------------- Shorten Page -------------------- */
function ShortenPage() {
  const [rows, setRows] = useState([emptyRow()]);
  const [links, setLinks] = useState(fetchLinks());
  const navigate = useNavigate();

  useEffect(() => storeLinks(links), [links]);

  const handleInputChange = (i, field, value) => {
    const updated = [...rows];
    updated[i][field] = value;
    setRows(updated);
  };

  const addRow = () => setRows(prev => prev.length < 5 ? [...prev, emptyRow()] : prev);
  const removeRow = i => setRows(prev => prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev);

  const createShortLinks = async () => {
    const existingLinks = fetchLinks();
    const newLinks = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      if (!isUrlValid(row.url)) {
        await Log("frontend", "error", "handler", `Row ${i+1}: Invalid URL -> ${row.url}`);
        alert(`Row ${i+1}: Invalid URL`);
        return;
      }

      let validity = parseInt(row.validity, 10) || 30;
      let shortcode = row.shortcode.trim() || createRandomShortcode(existingLinks.concat(newLinks));

      if (row.shortcode && !isShortcodeValid(row.shortcode)) {
        await Log("frontend", "warn", "handler", `Row ${i+1}: Invalid shortcode -> ${row.shortcode}`);
        alert(`Row ${i+1}: Invalid shortcode`);
        return;
      }

      if (existingLinks.some(l => l.shortcode === shortcode) || newLinks.some(l => l.shortcode === shortcode)) {
        await Log("frontend", "warn", "handler", `Row ${i+1}: Shortcode collision -> ${shortcode}`);
        alert(`Row ${i+1}: Shortcode already exists`);
        return;
      }

      const createdAt = new Date();
      const expiryAt = new Date(createdAt.getTime() + validity * 60000);
      const entry = { id: uuidv4(), originalUrl: row.url, shortcode, createdAt: createdAt.toISOString(), expiryAt: expiryAt.toISOString(), clicks: [] };
      newLinks.push(entry);
    }

    const merged = [...newLinks, ...existingLinks];
    setLinks(merged);
    storeLinks(merged);
    await Log("frontend", "info", "handler", `Created ${newLinks.length} short link(s)`);
    alert("Short links created!");
  };

  return (
    <Box>
      {/* Create Short Links */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: 3, boxShadow: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Create Short Links</Typography>
        <Grid container spacing={3}>
          {rows.map((r, i) => (
            <Grid item xs={12} key={i}>
              <Card sx={{ p: 2, bgcolor: "#f5f5f5" }}>
                <CardContent>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={6}>
                      <TextField fullWidth label={`URL ${i+1}`} value={r.url} onChange={e => handleInputChange(i, "url", e.target.value)} />
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <TextField fullWidth label="Validity (min)" value={r.validity} onChange={e => handleInputChange(i, "validity", e.target.value)} />
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <TextField fullWidth label="Shortcode (opt)" value={r.shortcode} onChange={e => handleInputChange(i, "shortcode", e.target.value)} />
                    </Grid>
                    <Grid item xs={12}>
                      <Stack direction="row" justifyContent="flex-end" spacing={2}>
                        <Button size="small" variant="outlined" onClick={() => removeRow(i)}>Remove</Button>
                        {i === rows.length -1 && rows.length < 5 && <Button size="small" variant="contained" onClick={addRow}>Add Row</Button>}
                      </Stack>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
          <Button variant="contained" size="large" onClick={createShortLinks}>Generate Links</Button>
        </Box>
      </Paper>

      {/* Recently Created */}
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Recently Created</Typography>
        <Table sx={{ borderRadius: 2 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: "#eee" }}>
              <TableCell>Short</TableCell>
              <TableCell>Original</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Expiry</TableCell>
              <TableCell>Clicks</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {links.map(l => (
              <TableRow key={l.id} hover>
                <TableCell><Link to={`/${l.shortcode}`}>{window.location.origin}/{l.shortcode}</Link></TableCell>
                <TableCell sx={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>{l.originalUrl}</TableCell>
                <TableCell>{new Date(l.createdAt).toLocaleString()}</TableCell>
                <TableCell>{new Date(l.expiryAt).toLocaleString()}</TableCell>
                <TableCell>{l.clicks.length}</TableCell>
                <TableCell>
                  <Tooltip title="Open link">
                    <IconButton component={Link} to={`/${l.shortcode}`}><LaunchIcon /></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}

/* -------------------- Redirect Handler -------------------- */
function Redirector() {
  const { code } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const links = fetchLinks();
      const target = links.find(l => l.shortcode === code);

      if (!target) {
        await Log("frontend", "error", "handler", `Shortcode not found: ${code}`);
        alert("Link not found");
        navigate("/");
        return;
      }

      if (new Date(target.expiryAt) < new Date()) {
        await Log("frontend", "info", "handler", `Expired link attempted: ${code}`);
        alert("Link expired");
        navigate("/");
        return;
      }

      const clickData = await getClickData();
      target.clicks.push(clickData);
      storeLinks(links.map(l => l.shortcode === code ? target : l));
      await Log("frontend", "info", "handler", `Link clicked: ${code}, total clicks: ${target.clicks.length}`);
      window.location.href = target.originalUrl;
    })();
  }, [code, navigate]);

  return <Box sx={{ textAlign: "center", mt: 8 }}><Typography>Redirecting...</Typography></Box>;
}

async function getClickData() {
  const timestamp = new Date().toISOString();
  const referrer = document.referrer || "direct";
  const userAgent = navigator.userAgent || "unknown";
  let coarseLocation = "unknown";

  if (navigator.geolocation) {
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000 }));
      coarseLocation = `${pos.coords.latitude.toFixed(2)},${pos.coords.longitude.toFixed(2)}`;
    } catch { coarseLocation = Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown"; }
  } else { coarseLocation = Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown"; }

  return { timestamp, referrer, userAgent, coarseLocation };
}

/* -------------------- Stats Page -------------------- */
function StatsPage() {
  const [links, setLinks] = useState(fetchLinks());
  const [logs, setLogs] = useState(() => JSON.parse(localStorage.getItem(LOGS_KEY) || "[]"));

  useEffect(() => {
    const listener = () => { setLinks(fetchLinks()); setLogs(JSON.parse(localStorage.getItem(LOGS_KEY) || "[]")); };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, []);

  const clearAllData = async () => {
    if (!window.confirm("Clear all links and logs?")) return;
    localStorage.removeItem(LINKS_KEY); localStorage.removeItem(LOGS_KEY);
    setLinks([]); setLogs([]);
    await Log("frontend", "info", "utils", "User cleared all local links and logs");
  };

  const viewDetails = (link) => {
    const win = window.open("", "_blank", "width=800,height=600");
    win.document.write(`<h3>Click Details</h3><p>Short: ${window.location.origin}/${link.shortcode}</p><p>Original: ${link.originalUrl}</p>`);
    win.document.write(`<p>Created: ${new Date(link.createdAt).toLocaleString()}</p><p>Expiry: ${new Date(link.expiryAt).toLocaleString()}</p>`);
    win.document.write('<table border="1" style="width:100%;border-collapse:collapse"><tr><th>#</th><th>Timestamp</th><th>Referrer</th><th>Location</th><th>User Agent</th></tr>');
    link.clicks.forEach((c, i) => {
      win.document.write(`<tr><td>${i+1}</td><td>${new Date(c.timestamp).toLocaleString()}</td><td>${c.referrer}</td><td>${c.coarseLocation}</td><td>${c.userAgent}</td></tr>`);
    });
    win.document.write("</table>");
  };

  return (
    <Box>
      <Paper sx={{ p: 3, mb: 4, borderRadius: 3, boxShadow: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>All Shortened URLs</Typography>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: "#eee" }}>
              <TableCell>Short</TableCell><TableCell>Original</TableCell><TableCell>Created</TableCell>
              <TableCell>Expiry</TableCell><TableCell>Clicks</TableCell><TableCell>Details</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {links.map(l => (
              <TableRow key={l.id} hover>
                <TableCell>{window.location.origin}/{l.shortcode}</TableCell>
                <TableCell sx={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>{l.originalUrl}</TableCell>
                <TableCell>{new Date(l.createdAt).toLocaleString()}</TableCell>
                <TableCell>{new Date(l.expiryAt).toLocaleString()}</TableCell>
                <TableCell>{l.clicks.length}</TableCell>
                <TableCell><Button size="small" variant="outlined" onClick={() => viewDetails(l)}>View</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
          <Button color="error" onClick={clearAllData}>Clear All</Button>
        </Box>
      </Paper>

      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Recent Logs</Typography>
        <Box sx={{ maxHeight: 300, overflowY: "auto" }}>
          {logs.map(log => (
            <Box key={log.id} sx={{ borderBottom: "1px solid #eee", p: 1 }}>
              <Typography variant="body2">[{new Date(log.timestamp).toLocaleString()}] <strong>{log.type}</strong> — {log.level}</Typography>
              <Typography variant="caption">{JSON.stringify(log.payload)}</Typography>
            </Box>
          ))}
        </Box>
      </Paper>
    </Box>
  );
}
