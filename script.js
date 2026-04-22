const loginContainer = document.getElementById("login-container");
const app = document.getElementById("app");
const formulario = document.getElementById("formulario");
const tipoSelect = document.getElementById("tipo");
const categoriaSelect = document.getElementById("categoria");
const inputMonto = document.getElementById("monto");

let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
let datosUsuario = [];
let usuarioActivo = null;
let chart;

const categorias = {
    ingreso: ["Sueldo", "Ventas", "Inversiones", "Regalo", "Bonos", "Freelance"],
    gasto: ["Comida", "Transporte", "Entretenimiento", "Salud", "Hogar", "Servicios"]
};

// --- FORMATEO DE PUNTOS EN TIEMPO REAL ---
inputMonto.addEventListener("input", (e) => {
    let value = e.target.value.replace(/\D/g, "");
    if (value) e.target.value = new Intl.NumberFormat('es-CO').format(value);
});

// --- NAVEGACIÓN Y ACCESO ---
function mostrarRegistro() {
    document.getElementById("auth-title").textContent = "Registrarse";
    document.getElementById("clave-confirm").style.display = "block";
    document.getElementById("login-actions").style.display = "none";
    document.getElementById("register-actions").style.display = "flex";
}

function mostrarLogin() {
    document.getElementById("auth-title").textContent = "Entrar";
    document.getElementById("clave-confirm").style.display = "none";
    document.getElementById("login-actions").style.display = "flex";
    document.getElementById("register-actions").style.display = "none";
}

function registrar() {
    const user = document.getElementById("usuario").value;
    const pass = document.getElementById("clave").value;
    const confirm = document.getElementById("clave-confirm").value;
    if (!user || !pass || pass !== confirm) return alert("Datos inválidos o contraseñas no coinciden");
    if (usuarios.find(u => u.user === user)) return alert("El usuario ya existe");
    usuarios.push({ user, pass });
    localStorage.setItem("usuarios", JSON.stringify(usuarios));
    alert("¡Registro exitoso!");
    mostrarLogin();
}

function login() {
    const user = document.getElementById("usuario").value;
    const pass = document.getElementById("clave").value;
    let encontrado = usuarios.find(u => u.user === user && u.pass === pass);
    if (encontrado) {
        usuarioActivo = user;
        loginContainer.style.display = "none";
        app.style.display = "block";
        document.getElementById("bienvenida").textContent = `Hola, ${user}`;
        datosUsuario = JSON.parse(localStorage.getItem(`datos_${user}`)) || [];
        actualizarInterfaz();
        actualizarCategorias();
    } else alert("Usuario o clave incorrectos");
}

function cerrarSesion() {
    usuarioActivo = null;
    app.style.display = "none";
    loginContainer.style.display = "flex";
}

// --- LÓGICA DE NEGOCIO ---
function actualizarCategorias() {
    const tipo = tipoSelect.value;
    document.getElementById("label-categoria").textContent = tipo === "ingreso" ? "Opciones de Ingreso" : "Opciones de Gasto";
    categoriaSelect.innerHTML = "";
    categorias[tipo].forEach(cat => {
        const option = document.createElement("option");
        option.value = cat; option.textContent = cat;
        categoriaSelect.appendChild(option);
    });
}

tipoSelect.addEventListener("change", actualizarCategorias);

formulario.addEventListener("submit", e => {
    e.preventDefault();
    const montoLimpio = Number(inputMonto.value.replace(/\./g, ""));
    const tipo = tipoSelect.value;

    if (tipo === "gasto") {
        const tIng = datosUsuario.filter(d => d.tipo === "ingreso").reduce((acc, curr) => acc + curr.monto, 0);
        if (tIng <= 0) return alert("Debes registrar ingresos primero.");
    }

    datosUsuario.push({
        monto: montoLimpio,
        descripcion: document.getElementById("descripcion").value,
        tipo: tipo,
        categoria: categoriaSelect.value,
        fecha: new Date().toLocaleDateString(),
        fechaISO: new Date().toISOString()
    });

    localStorage.setItem(`datos_${usuarioActivo}`, JSON.stringify(datosUsuario));
    formulario.reset();
    actualizarCategorias();
    actualizarInterfaz();
    showToast("¡Movimiento guardado!");
});

function eliminar(index) {
    datosUsuario.splice(index, 1);
    localStorage.setItem(`datos_${usuarioActivo}`, JSON.stringify(datosUsuario));
    actualizarInterfaz();
}

function actualizarInterfaz() {
    const historial = document.getElementById("historial");
    historial.innerHTML = "";
    let tIng = 0, tGas = 0;
    let ingHoy = 0, gasHoy = 0, ingSemana = 0, gasSemana = 0, ingMes = 0, gasMes = 0;
    const hoy = new Date();

    datosUsuario.forEach((d, i) => {
        const fechaMov = new Date(d.fechaISO);
        const diff = (hoy - fechaMov) / (1000 * 60 * 60 * 24);

        if (d.tipo === "ingreso") {
            tIng += d.monto;
            if (fechaMov.toDateString() === hoy.toDateString()) ingHoy += d.monto;
            if (diff <= 7) ingSemana += d.monto;
            if (fechaMov.getMonth() === hoy.getMonth()) ingMes += d.monto;
        } else {
            tGas += d.monto;
            if (fechaMov.toDateString() === hoy.toDateString()) gasHoy += d.monto;
            if (diff <= 7) gasSemana += d.monto;
            if (fechaMov.getMonth() === hoy.getMonth()) gasMes += d.monto;
        }

        const li = document.createElement("li");
        li.innerHTML = `<div><strong>${d.descripcion}</strong><br><small>${d.categoria} - ${d.fecha}</small></div>
            <div style="text-align: right"><span class="${d.tipo}">${d.tipo === 'ingreso' ? '+' : '-'}${money(d.monto)}</span>
            <button class="eliminar" onclick="eliminar(${i})">×</button></div>`;
        historial.appendChild(li);
    });

    document.getElementById("ingresos").textContent = money(tIng);
    document.getElementById("gastos").textContent = money(tGas);
    document.getElementById("balance").textContent = money(tIng - tGas);
    
    document.getElementById("ing-hoy").textContent = money(ingHoy);
    document.getElementById("gas-hoy").textContent = money(gasHoy);
    document.getElementById("ing-semana").textContent = money(ingSemana);
    document.getElementById("gas-semana").textContent = money(gasSemana);
    document.getElementById("ing-mes").textContent = money(ingMes);
    document.getElementById("gas-mes").textContent = money(gasMes);

    const porc = (tGas / tIng) * 100 || 0;
    document.getElementById("porcentaje").textContent = `${porc.toFixed(1)}% de ingresos gastados`;
    dibujarGrafica(tIng - tGas, tGas);
}

function money(n) { return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }); }

function dibujarGrafica(ing, gas) {
    const ctx = document.getElementById("grafica").getContext("2d");
    if (chart) chart.destroy();
    chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Disponible', 'Gastado'],
            datasets: [{ data: [ing > 0 ? ing : 0, gas], backgroundColor: ['#10b981', '#ef4444'], borderColor: '#1a1100', borderWidth: 2 }]
        },
        options: { maintainAspectRatio: false, plugins: { legend: { labels: { color: '#cbd5e1' } } } }
    });
}

function showToast(msj) {
    const t = document.getElementById("toast");
    t.textContent = msj; t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2000);
}

actualizarCategorias();