import { useEffect, useState } from "react";
import api from "./api";
import {
  Wallet, LogOut, Plus, RefreshCw, CheckCircle,
  XCircle, Clock, Users, FileText, Trash2, X
} from "lucide-react";
import "./style.css";

const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login");
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    loanType: "HOME", amount: "", tenureMonths: 12, purpose: ""
  });
  const [auth, setAuth] = useState({
    name: "", email: "", password: "", age: 18
  });

  const notify = msg => {
    setMessage(msg);
    setTimeout(() => setMessage(""), 3500);
  };

  const loadDashboard = async (current = user) => {
    if (!current) return;
    setLoading(true);
    try {
      if (current.role === "ADMIN") {
        const [r, u] = await Promise.all([
          api.get("/requests"),
          api.get("/users")
        ]);
        setRequests(r.data.data);
        setUsers(u.data.data);
        setPage("admin");
      } else {
        const r = await api.get("/requests/my");
        setRequests(r.data.data);
        setPage("customer");
      }
    } catch (e) {
      notify(e.response?.data?.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get("/auth/me")
      .then(r => {
        setUser(r.data.data);
        loadDashboard(r.data.data);
      })
      .catch(() => setPage("login"));
  }, []);

  const login = async e => {
    e.preventDefault();
    try {
      const r = await api.post("/auth/login", {
        email: auth.email, password: auth.password
      });
      setUser(r.data.data);
      notify("Login successful");
      loadDashboard(r.data.data);
    } catch (e) {
      notify(e.response?.data?.message || "Login failed");
    }
  };

  const register = async e => {
    e.preventDefault();
    try {
      await api.post("/auth/register", auth);
      notify("Registration successful. Please log in.");
      setPage("login");
    } catch (e) {
      notify(e.response?.data?.message || "Registration failed");
    }
  };

  const logout = async () => {
    try { await api.post("/auth/logout"); } catch {}
    setUser(null);
    setRequests([]);
    setPage("login");
  };

  const submitRequest = async e => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/requests/${editing}`, form);
        notify("Request updated successfully");
      } else {
        await api.post("/requests", {
          ...form,
          amount: Number(form.amount),
          tenureMonths: Number(form.tenureMonths)
        });
        notify("Loan request submitted successfully");
      }
      setEditing(null);
      setForm({ loanType: "HOME", amount: "", tenureMonths: 12, purpose: "" });
      await loadDashboard();
    } catch (e) {
      notify(e.response?.data?.message || "Unable to save request");
    }
  };

  const editRequest = r => {
    setEditing(r._id);
    setForm({
      loanType: r.loanType,
      amount: r.amount,
      tenureMonths: r.tenureMonths,
      purpose: r.purpose
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelRequest = async id => {
    if (!confirm("Cancel this loan request?")) return;
    try {
      await api.patch(`/requests/${id}/cancel`);
      notify("Request cancelled");
      loadDashboard();
    } catch (e) {
      notify(e.response?.data?.message || "Cancellation failed");
    }
  };

  const decide = async (r, status) => {
    const remarks = prompt(
      status === "REJECTED" ? "Enter rejection remarks (required):" : "Optional remarks:"
    );
    if (remarks === null) return;
    if (status === "REJECTED" && !remarks.trim()) {
      notify("Rejection remarks are required");
      return;
    }
    try {
      await api.patch(`/requests/${r._id}/status`, { status, remarks });
      notify(`Request ${status.toLowerCase()}`);
      loadDashboard();
    } catch (e) {
      notify(e.response?.data?.message || "Decision failed");
    }
  };

  const deleteUser = async id => {
    if (!confirm("Delete this customer and all their loan requests?")) return;
    try {
      const r = await api.delete(`/users/${id}`);
      notify(`${r.data.message} (${r.data.deletedRequests} requests deleted)`);
      loadDashboard();
    } catch (e) {
      notify(e.response?.data?.message || "Delete failed");
    }
  };

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === "PENDING").length,
    approved: requests.filter(r => r.status === "APPROVED").length,
    rejected: requests.filter(r => r.status === "REJECTED").length
  };

  const statusClass = s => s.toLowerCase();

  const RequestCards = ({ admin = false }) => (
    <div className="request-list">
      {requests.length === 0 && <div className="empty">No loan requests found.</div>}
      {requests.map(r => (
        <article className="request-card" key={r._id}>
          <div className="request-top">
            <div>
              <span className="loan-type">{r.loanType} LOAN</span>
              <h3>{money(r.amount)}</h3>
              <p>{r.tenureMonths} months · {r.purpose}</p>
            </div>
            <span className={`status ${statusClass(r.status)}`}>{r.status}</span>
          </div>
          {admin && r.user && (
            <div className="customer">
              <strong>{r.user.name}</strong>
              <span>{r.user.email}</span>
            </div>
          )}
          {r.remarks && <p className="remarks">Remarks: {r.remarks}</p>}
          <div className="card-footer">
            <span>{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>
            {r.reviewedBy && <span>Reviewed by {r.reviewedBy.name}</span>}
          </div>
          <div className="actions">
            {!admin && r.status === "PENDING" && <>
              <button className="secondary" onClick={() => editRequest(r)}>Edit</button>
              <button className="danger" onClick={() => cancelRequest(r._id)}>Cancel</button>
            </>}
            {admin && r.status === "PENDING" && <>
              <button className="success" onClick={() => decide(r, "APPROVED")}>
                <CheckCircle size={15}/> Approve
              </button>
              <button className="danger" onClick={() => decide(r, "REJECTED")}>
                <XCircle size={15}/> Reject
              </button>
            </>}
          </div>
        </article>
      ))}
    </div>
  );

  if (page === "login" || page === "register") {
    const isRegister = page === "register";
    return (
      <main className="auth-page">
        <section className="auth-visual">
          <div className="brand"><Wallet size={28}/> BankFlow</div>
          <div>
            <span className="eyebrow">SMARTER BANKING</span>
            <h1>Your plans.<br/>Our support.</h1>
            <p>Apply for a loan and track every step of your application in one place.</p>
          </div>
          <span className="visual-foot">Secure · Simple · Transparent</span>
        </section>
        <section className="auth-panel">
          <form className="auth-form" onSubmit={isRegister ? register : login}>
            <span className="eyebrow">WELCOME TO BANKFLOW</span>
            <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
            <p>{isRegister ? "Register to start your loan application." : "Sign in to continue to your dashboard."}</p>
            {isRegister && <>
              <label>Full name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="Your name"/></label>
              <label>Age<input required type="number" min="18" value={auth.age} onChange={e=>setAuth({...auth,age:e.target.value})}/></label>
            </>}
            <label>Email address<input required type="email" value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@example.com"/></label>
            <label>Password<input required type="password" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="Enter password"/></label>
            <button className="primary full">{isRegister ? "Create account" : "Sign in"} →</button>
            <p className="switch">{isRegister ? "Already registered?" : "New to BankFlow?"} <button type="button" onClick={()=>setPage(isRegister?"login":"register")}>{isRegister?"Sign in":"Create account"}</button></p>
          </form>
        </section>
        {message && <div className="toast">{message}</div>}
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><Wallet size={25}/> BankFlow</div>
        <div className="side-label">WORKSPACE</div>
        <button className="nav-active"><FileText size={18}/> {user?.role === "ADMIN" ? "All requests" : "My requests"}</button>
        {user?.role === "ADMIN" && <button onClick={()=>document.getElementById("customers")?.scrollIntoView({behavior:"smooth"})}><Users size={18}/> Customers</button>}
        <div className="side-bottom">
          <div className="profile">{user?.name?.[0]?.toUpperCase()}<div><strong>{user?.name}</strong><small>{user?.role}</small></div></div>
          <button onClick={logout}><LogOut size={17}/> Sign out</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><span className="eyebrow">BANKFLOW / WORKSPACE</span><h2>{user?.role === "ADMIN" ? "Admin dashboard" : "Customer dashboard"}</h2></div>
          <button className="secondary" onClick={()=>loadDashboard()}><RefreshCw size={15}/> Refresh</button>
        </header>

        <section className="welcome">
          <div><span className="eyebrow">OVERVIEW</span><h1>Hello, {user?.name?.split(" ")[0]} 👋</h1><p>Here's the latest activity on your loan requests.</p></div>
          {user?.role === "USER" && <button className="primary" onClick={()=>document.getElementById("apply")?.scrollIntoView({behavior:"smooth"})}><Plus size={17}/> Apply for loan</button>}
        </section>

        <section className="stats">
          <div className="stat"><span>Total requests</span><strong>{stats.total}</strong><FileText/></div>
          <div className="stat"><span>Pending</span><strong>{stats.pending}</strong><Clock/></div>
          <div className="stat"><span>Approved</span><strong>{stats.approved}</strong><CheckCircle/></div>
          <div className="stat"><span>Rejected</span><strong>{stats.rejected}</strong><XCircle/></div>
        </section>

        {user?.role === "USER" && (
          <section className="panel" id="apply">
            <div className="panel-heading"><div><span className="eyebrow">LOAN APPLICATION</span><h2>{editing ? "Edit your application" : "Apply for a new loan"}</h2></div></div>
            <form className="loan-form" onSubmit={submitRequest}>
              <label>Loan type<select value={form.loanType} onChange={e=>setForm({...form,loanType:e.target.value})}><option>HOME</option><option>PERSONAL</option><option>EDUCATION</option><option>VEHICLE</option></select></label>
              <label>Loan amount (₹)<input required type="number" min="10000" max="10000000" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="e.g. 500000"/></label>
              <label>Tenure (months)<input required type="number" min="6" max="360" value={form.tenureMonths} onChange={e=>setForm({...form,tenureMonths:e.target.value})}/></label>
              <label className="wide">Purpose<textarea required minLength="10" maxLength="200" value={form.purpose} onChange={e=>setForm({...form,purpose:e.target.value})} placeholder="Tell us why you need this loan (10–200 characters)"/></label>
              <div className="wide form-actions"><button className="primary">{editing ? "Save changes" : "Submit application"} →</button>{editing && <button type="button" className="secondary" onClick={()=>{setEditing(null);setForm({loanType:"HOME",amount:"",tenureMonths:12,purpose:""});}}>Cancel edit</button>}</div>
            </form>
          </section>
        )}

        <section className="panel">
          <div className="panel-heading"><div><span className="eyebrow">APPLICATIONS</span><h2>{user?.role === "ADMIN" ? "All loan requests" : "Your loan requests"}</h2></div><span className="count">{requests.length} records</span></div>
          {loading ? <div className="empty">Loading requests...</div> : <RequestCards admin={user?.role === "ADMIN"}/>}
        </section>

        {user?.role === "ADMIN" && (
          <section className="panel" id="customers">
            <div className="panel-heading"><div><span className="eyebrow">CUSTOMER MANAGEMENT</span><h2>Registered customers</h2></div><span className="count">{users.length} users</span></div>
            <div className="user-list">
              {users.filter(u=>u.role==="USER").map(u=>(
                <div className="user-row" key={u._id}>
                  <div className="avatar">{u.name[0]}</div>
                  <div className="user-info"><strong>{u.name}</strong><span>{u.email}</span></div>
                  <button className="danger icon-button" title="Delete customer and their requests" onClick={()=>deleteUser(u._id)}><Trash2 size={17}/></button>
                </div>
              ))}
              {users.filter(u=>u.role==="USER").length===0 && <div className="empty">No customers registered.</div>}
            </div>
          </section>
        )}
        <footer>BankFlow · Secure loan request management</footer>
      </main>
      {message && <div className="toast">{message}</div>}
    </div>
  );
}

export default App;
