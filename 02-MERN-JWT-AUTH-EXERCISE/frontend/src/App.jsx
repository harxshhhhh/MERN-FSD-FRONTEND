import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Users, LogOut, LayoutDashboard, UserCircle, Trash2, Pencil, Lock, Mail, UserPlus, RefreshCw } from "lucide-react";
import api from "./api";
import "./style.css";

function AuthLayout({ children }) {
  return <div className="auth-page">
    <div className="auth-brand"><ShieldCheck size={34}/><span>SecureAuth</span></div>
    <div className="auth-card">{children}</div>
    <p className="footer-note">MERN FSD · Exercise 02 · Secure Cookie Authentication</p>
  </div>;
}

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/login", form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to login");
    } finally {
      setLoading(false);
    }
  }

  return <AuthLayout>
    <div className="auth-heading">
      <span className="eyebrow">WELCOME BACK</span>
      <h1>Sign in</h1>
      <p>Enter your account details to continue.</p>
    </div>
    {error && <div className="alert">{error}</div>}
    <form onSubmit={submit}>
      <label>Email address</label>
      <div className="field"><Mail size={18}/><input type="email" placeholder="you@example.com" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
      <label>Password</label>
      <div className="field"><Lock size={18}/><input type="password" placeholder="Enter your password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div>
      <button className="primary" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button>
    </form>
    <p className="auth-switch">Don't have an account? <Link to="/register">Create account</Link></p>
  </AuthLayout>;
}

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", age: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", { ...form, age: Number(form.age) });
      alert("Registration successful. Please sign in.");
      navigate("/login");
    } catch (err) {
      const data = err.response?.data;
      setError(data?.errors?.join(", ") || data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return <AuthLayout>
    <div className="auth-heading">
      <span className="eyebrow">GET STARTED</span>
      <h1>Create account</h1>
      <p>Register to access your secure dashboard.</p>
    </div>
    {error && <div className="alert">{error}</div>}
    <form onSubmit={submit}>
      <label>Full name</label>
      <div className="field"><UserCircle size={18}/><input placeholder="Your name" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div>
      <label>Email address</label>
      <div className="field"><Mail size={18}/><input type="email" placeholder="you@example.com" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
      <label>Password</label>
      <div className="field"><Lock size={18}/><input type="password" minLength="8" placeholder="Min. 8 characters" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div>
      <label>Age</label>
      <div className="field"><input type="number" min="18" placeholder="Your age" required value={form.age} onChange={e=>setForm({...form,age:e.target.value})}/></div>
      <button className="primary" disabled={loading}>{loading ? "Creating..." : "Create account"}</button>
    </form>
    <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
  </AuthLayout>;
}

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/auth/me");
      setUser(response.data.data);
      if (response.data.data.role === "ADMIN") {
        const result = await api.get("/users");
        setUsers(result.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Session expired. Please sign in.");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDashboard(); }, []);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      setError(err.response?.data?.message || "Logout failed");
    }
    navigate("/login");
  }

  async function saveUser(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name: editing.name, email: editing.email, age: Number(editing.age), role: editing.role };
      await api.patch(`/users/${editing._id}`, payload);
      setEditing(null);
      await loadDashboard();
    } catch (err) {
      alert(err.response?.data?.errors?.join(", ") || err.response?.data?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function deleteUser(id) {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api.delete(`/users/${id}`);
      await loadDashboard();
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    }
  }

  if (loading) return <div className="loading"><RefreshCw className="spin"/> Loading dashboard...</div>;
  if (!user) return <Navigate to="/login" replace/>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><ShieldCheck size={29}/> SecureAuth</div>
      <div className="side-label">WORKSPACE</div>
      <div className="side-link active"><LayoutDashboard size={18}/> Dashboard</div>
      <div className="side-label">ACCOUNT</div>
      <div className="side-link"><UserCircle size={18}/> My profile</div>
      <div className="sidebar-bottom">
        <div className="mini-profile"><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><div><b>{user.name}</b><small>{user.role}</small></div></div>
        <button className="logout-button" onClick={logout}><LogOut size={17}/> Sign out</button>
      </div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div><span className="eyebrow">WORKSPACE / OVERVIEW</span><h2>Dashboard</h2></div><span className={`role-pill ${user.role.toLowerCase()}`}>{user.role}</span></header>

      {error && <div className="alert">{error}</div>}
      <section className="welcome">
        <div><span className="eyebrow">YOUR ACCOUNT</span><h1>Hello, {user.name} 👋</h1><p>Welcome to your secure authentication dashboard.</p></div>
        <div className="welcome-icon"><ShieldCheck size={42}/></div>
      </section>

      <div className="stats-grid">
        <div className="stat-card"><span>Account status</span><strong className="status-active">● Active</strong><small>Authenticated session</small></div>
        <div className="stat-card"><span>Account role</span><strong>{user.role}</strong><small>Access permissions</small></div>
        <div className="stat-card"><span>Member since</span><strong>{new Date(user.createdAt).toLocaleDateString()}</strong><small>Registration date</small></div>
      </div>

      <section className="panel">
        <div className="panel-heading"><div><h3><UserCircle size={20}/> Profile information</h3><p>Your registered account details</p></div></div>
        <div className="profile-grid">
          <div><small>FULL NAME</small><strong>{user.name}</strong></div>
          <div><small>EMAIL ADDRESS</small><strong>{user.email}</strong></div>
          <div><small>AGE</small><strong>{user.age}</strong></div>
          <div><small>ROLE</small><strong>{user.role}</strong></div>
        </div>
      </section>

      {user.role === "ADMIN" && <section className="panel">
        <div className="panel-heading"><div><h3><Users size={20}/> User management</h3><p>Manage registered accounts and access roles.</p></div><span className="count-pill">{users.length} users</span></div>
        <div className="table-wrap"><table><thead><tr><th>USER</th><th>EMAIL</th><th>AGE</th><th>ROLE</th><th>ACTIONS</th></tr></thead>
          <tbody>{users.map(item=><tr key={item._id}><td><b>{item.name}</b></td><td>{item.email}</td><td>{item.age}</td><td><span className={`role-pill ${item.role.toLowerCase()}`}>{item.role}</span></td><td><div className="actions"><button className="icon-btn" title="Edit user" onClick={()=>setEditing({...item})}><Pencil size={16}/></button>{item._id !== user._id && <button className="icon-btn danger" title="Delete user" onClick={()=>deleteUser(item._id)}><Trash2 size={16}/></button>}</div></td></tr>)}</tbody>
        </table></div>
      </section>}

      {editing && <div className="modal-backdrop"><form className="modal" onSubmit={saveUser}>
        <h3>Edit user</h3>
        <label>Name</label><input value={editing.name || ""} required onChange={e=>setEditing({...editing,name:e.target.value})}/>
        <label>Email</label><input type="email" value={editing.email || ""} required onChange={e=>setEditing({...editing,email:e.target.value})}/>
        <label>Age</label><input type="number" min="18" value={editing.age || ""} required onChange={e=>setEditing({...editing,age:e.target.value})}/>
        <label>Role</label><select value={editing.role} onChange={e=>setEditing({...editing,role:e.target.value})}><option value="USER">USER</option><option value="ADMIN">ADMIN</option></select>
        <div className="modal-actions"><button type="button" className="secondary" onClick={()=>setEditing(null)}>Cancel</button><button className="primary" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button></div>
      </form></div>}
    </main>
  </div>;
}

function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Navigate to="/login" replace/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/>
    <Route path="/dashboard" element={<Dashboard/>}/>
    <Route path="*" element={<Navigate to="/login" replace/>}/>
  </Routes></BrowserRouter>;
}

export default App;
