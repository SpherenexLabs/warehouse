import React, { useEffect, useState, useRef } from "react";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue } from "firebase/database";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import "./Warehouse.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const firebaseConfig = {
  apiKey: "AIzaSyAXHnvNZkb00PXbG5JidbD4PbRgf7l6Lgg",
  authDomain: "v2v-communication-d46c6.firebaseapp.com",
  databaseURL: "https://v2v-communication-d46c6-default-rtdb.firebaseio.com",
  projectId: "v2v-communication-d46c6",
  storageBucket: "v2v-communication-d46c6.firebasestorage.app",
  messagingSenderId: "536888356116",
  appId: "1:536888356116:web:983424cdcaf8efdd4e2601",
  measurementId: "G-H0YN6PE3S1",
};

const app = initializeApp(firebaseConfig, "warehouse");
const db = getDatabase(app);

function isNumeric(v) {
  return !isNaN(parseFloat(v)) && isFinite(v);
}

function toNumber(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return v;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

export default function WareHouse() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [latest, setLatest] = useState({});
  const [series, setSeries] = useState({});
  const [path] = useState("/WareHouse");
  const [toasts, setToasts] = useState([]);
  const particlesCanvasRef = useRef(null);
  const animationRef = useRef(null);

  const showToast = (message, type = "warning") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (email === "admin@gmail.com" && password === "admin123") {
      setIsAuthenticated(true);
      setError("");
    } else {
      setError("Invalid email or password");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setEmail("");
    setPassword("");
    setError("");
  };

  useEffect(() => {
    const dbRef = ref(db, path);
    const unsub = onValue(dbRef, (snapshot) => {
      const val = snapshot.val();
      if (!val) {
        setLatest({});
        setSeries({});
        return;
      }

      // If the node is a list of timestamped records (object of objects)
      if (typeof val === "object" && !Array.isArray(val)) {
        const keys = Object.keys(val);
        const firstChild = val[keys[0]];
        if (typeof firstChild === "object") {
          // aggregate per field
          const fields = {};
          keys
            .slice()
            .sort()
            .forEach((k) => {
              const rec = val[k];
              const t = isNaN(Number(k)) ? k : Number(k);
              Object.entries(rec).forEach(([field, value]) => {
                if (!fields[field]) fields[field] = [];
                fields[field].push({ x: t, y: toNumber(value) ?? value });
              });
            });

          // latest values are from the last key
          const lastRec = val[keys[keys.length - 1]] || {};
          
          // Check for alerts and show toast notifications
          if (lastRec.Door === "2" || lastRec.Door === 2) {
            showToast("⚠️ Pressed Wrong Pattern!", "error");
          }
          if (lastRec.Fan === "1" || lastRec.Fan === 1) {
            showToast("🌀 Fan is ON", "success");
          }
          if (lastRec.Door === "1" || lastRec.Door === 1) {
            showToast("🚪 Door is ON", "info");
          }
          
          setLatest(lastRec);

          const seriesOut = {};
          Object.entries(fields).forEach(([f, arr]) => {
            seriesOut[f] = arr;
          });
          setSeries(seriesOut);
          return;
        }
      }

      // Otherwise treat val as a single record (flat object of fields)
      if (typeof val === "object") {
        // Check for alerts and show toast notifications
        if (val.Door === "2" || val.Door === 2) {
          showToast("⚠️ Pressed Wrong Pattern!", "error");
        }
        if (val.Fan === "1" || val.Fan === 1) {
          showToast("🌀 Fan is ON", "success");
        }
        if (val.Door === "1" || val.Door === 1) {
          showToast("🚪 Door is ON", "info");
        }
        
        setLatest(val);
        setSeries({});
        return;
      }

      // fallback single value
      setLatest({ value: val });
      setSeries({});
    });

    return () => unsub();
  }, [path]);

  // Animated particles background effect
  useEffect(() => {
    const canvas = particlesCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const particles = [];
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 1,
      });
    }

    const animate = () => {
      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;

      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(59, 130, 246, 0.5)";
        ctx.fill();
      });

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(59, 130, 246, ${0.2 * (1 - distance / 100)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Get icon for each field
  const getFieldIcon = (field) => {
    const icons = {
      Dispenser: "💧",
      Door: "🚪",
      Fan: "🌀",
      Gas: "🔥",
      Humidity: "💨",
      Pin: "🔐",
      Temperature: "🌡️",
      Weight1: "⚖️",
      Weight2: "⚖️",
    };
    return icons[field] || "📊";
  };

  // Get status color based on field and value
  const getFieldStatus = (field, value) => {
    if (field === "Door") {
      return value === "0" ? "status-closed" : "status-open";
    }
    if (field === "Fan" || field === "Dispenser") {
      return value === "0" ? "status-off" : "status-on";
    }
    if (field === "Temperature") {
      const temp = parseFloat(value);
      if (temp > 35) return "status-high";
      if (temp < 15) return "status-low";
      return "status-normal";
    }
    if (field === "Humidity") {
      const hum = parseFloat(value);
      if (hum > 70) return "status-high";
      if (hum < 30) return "status-low";
      return "status-normal";
    }
    if (field === "Gas") {
      const gas = parseFloat(value);
      if (gas > 100) return "status-danger";
      return "status-safe";
    }
    return "status-normal";
  };

  // Format value display
  const formatValue = (field, value) => {
    if (field === "Temperature") return `${value}°C`;
    if (field === "Humidity") return `${value}%`;
    if (field === "Weight1" || field === "Weight2") return `${value} kg`;
    if (field === "Door") return value === "0" ? "Closed" : "Open";
    if (field === "Fan" || field === "Dispenser") return value === "0" ? "OFF" : "ON";
    return value;
  };

  // Build chart components for numeric series
  const chartFields = Object.keys(series).filter((f) => 
    isNumeric(series[f][0]?.y) && !["Dispenser", "Door", "Fan"].includes(f)
  );

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <h1 className="login-title">🏭 WareHouse Admin</h1>
            <p className="login-subtitle">Secure Access Portal</p>
          </div>
          <form onSubmit={handleLogin} className="login-form">
            <div className="input-group">
              <label htmlFor="email" className="input-label">Email Address</label>
              <input
                type="email"
                id="email"
                className="input-field"
                placeholder="admin@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <label htmlFor="password" className="input-label">Password</label>
              <input
                type="password"
                id="password"
                className="input-field"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <div className="error-message">{error}</div>}
            <button type="submit" className="login-button">
              Login to Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="warehouse-root">
      <div className="warehouse-header">
        <canvas ref={particlesCanvasRef} className="particles-canvas"></canvas>
        <div className="header-content">
          <h1 className="warehouse-title">🏭 WareHouse Monitoring System</h1>
          <p className="warehouse-subtitle">Real-time environmental and security monitoring</p>
          <button onClick={handleLogout} className="logout-button">Logout</button>
        </div>
      </div>

      <div className="warehouse-grid">
        {Object.entries(latest).length === 0 && (
          <div className="no-data">No data found at path `{path}`</div>
        )}

        {Object.entries(latest).map(([key, value]) => (
          <div
            key={key}
            className={`warehouse-card ${getFieldStatus(key, value)}`}
            data-field={key}
          >
            <div className="card-icon">{getFieldIcon(key)}</div>
            <div className="card-content">
              <div className="card-label">{key}</div>
              {key === "Fan" ? (
                <div className="toggle-switch">
                  <input
                    type="checkbox"
                    id="fan-toggle"
                    className="toggle-input"
                    checked={value !== "0"}
                    readOnly
                  />
                  <label htmlFor="fan-toggle" className="toggle-label">
                    <span className="toggle-slider"></span>
                  </label>
                  <span className="toggle-status">{value === "0" ? "OFF" : "ON"}</span>
                </div>
              ) : (
                <div className="card-value">{formatValue(key, value)}</div>
              )}
            </div>
            <div className="card-pulse"></div>
          </div>
        ))}
      </div>

      {/* Wave graphs for Temperature and Humidity */}
      <div className="wave-graphs-section">
        {latest.Temperature !== undefined && (
          <div className="wave-card">
            <h3 className="wave-title">🌡️ Temperature Wave</h3>
            <WaveGraph amplitude={Number(latest.Temperature)} color="#f59e0b" label={`${latest.Temperature}°C`} />
          </div>
        )}
        {latest.Humidity !== undefined && (
          <div className="wave-card">
            <h3 className="wave-title">💨 Humidity Wave</h3>
            <WaveGraph amplitude={Number(latest.Humidity)} color="#3b82f6" label={`${latest.Humidity}%`} />
          </div>
        )}
      </div>

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span className="toast-message">{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// WaveGraph component - displays animated sine wave based on amplitude value
function WaveGraph({ amplitude = 1, color = "#3b82f6", label = "" }) {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    
    let frame = 0;
    let anim;
    
    function draw() {
      ctx.clearRect(0, 0, width, height);
      
      // Draw grid lines
      ctx.strokeStyle = "rgba(0, 0, 0, 0.05)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = (height / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      
      // Draw wave
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      
      const scaledAmplitude = (amplitude / 100) * (height / 3);
      
      for (let x = 0; x < width; x++) {
        const y = height / 2 + Math.sin((x + frame) * 0.03) * scaledAmplitude;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      
      // Draw value label
      ctx.fillStyle = color;
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, width / 2, height / 2 - scaledAmplitude - 20);
      
      frame += 2;
      anim = requestAnimationFrame(draw);
    }
    
    draw();
    
    return () => {
      if (anim) cancelAnimationFrame(anim);
    };
  }, [amplitude, color, label]);
  
  return (
    <div className="wave-container">
      <canvas ref={canvasRef} className="wave-canvas" />
    </div>
  );
}
