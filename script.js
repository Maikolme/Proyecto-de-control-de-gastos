// Referencias de UI
const loginContainer = document.getElementById("login-container");
const app = document.getElementById("app");
const formulario = document.getElementById("formulario");
const tipoSelect = document.getElementById("tipo");
const categoriaSelect = document.getElementById("categoria");

// Datos globales
let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
let datosUsuario = [];
let usuarioActivo = null;
let chart;

const categorias = {
    ingreso: ["Sueldo", "Ventas", "Inversiones", "Regalo", "Bonos", "Freelance", "Reembolso"],
    gasto: ["Comida", "Transporte", "Entretenimiento", "Salud", "Hogar", "Educación", "Servicios", "Ropa", "Mascotas", "Deudas"]
};

// --- NAVEGACIÓN DE ACCESO ---

function mostrarRegistro() {
    document.getElementById("auth-title").textContent = "Registrarse";
    document.getElementById("auth-desc").textContent = "Crea tu cuenta para empezar a ahorrar.";
    document.getElementById("clave-confirm").style.display = "block";
    document.getElementById("login-actions").style.display = "none";
    document.getElementById("register-actions").style.display = "flex";
}

function mostrarLogin() {
    document.getElementById("auth-title").textContent = "Entrar";
    document.getElementById("auth-desc").textContent = "Gestiona tus finanzas personales con facilidad.";
    document.getElementById("clave-confirm").style.display = "none";
    document.getElementById("login-actions").style.display = "flex";
    document.getElementById("register-actions").style.display = "none";
}

// --- SISTEMA DE AUTENTICACIÓN ---

function registrar() {
    const user = document.getElementById("usuario").value;
    const pass = document.getElementById("clave").value;
    const confirmPass = document.getElementById("clave-confirm").value;

    if (!user || !pass) return alert("Ingresa usuario y contraseña");
    if (pass !== confirmPass) return alert("Las contraseñas no coinciden");
    if (usuarios.find(u => u.user === user)) return alert("El usuario ya existe");

    usuarios.push({ user, pass });
    localStorage.setItem("usuarios", JSON.stringify(usuarios));
    alert("¡Usuario registrado con éxito!");
    
    document.getElementById("clave-confirm").value = "";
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
    } else {
        alert("Credenciales incorrectas");
    }
}

function cerrarSesion() {
    usuarioActivo = null;
    datosUsuario = [];
    app.style.display = "none";
    loginContainer.style.display = "flex";
    document.getElementById("usuario").value = "";
    document.getElementById("clave").value = "";
    document.getElementById("clave-confirm").value = "";
    if (chart) chart.destroy();
}

// --- LÓGICA DE FINANZAS ---

function actualizarCategorias() {
    const tipo = tipoSelect.value;
    categoriaSelect.innerHTML = "";
    categorias[tipo].forEach(cat => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        categoriaSelect.appendChild(option);
    });
}

tipoSelect.addEventListener("change", actualizarCategorias);

formulario.addEventListener("submit", e => {
    e.preventDefault();
    
    const monto = Number(document.getElementById("monto").value);
    const tipo = tipoSelect.value;

    if (tipo === "gasto") {
        const totalIngresos = datosUsuario
            .filter(d => d.tipo === "ingreso")
            .reduce((acc, curr) => acc + curr.monto, 0);

        if (totalIngresos <= 0) {
            alert("No puedes registrar gastos si no tienes ingresos registrados.");
            return;
        }
    }

    const nuevoMov = {
        monto: monto,
        descripcion: document.getElementById("descripcion").value,
        tipo: tipo,
        categoria: categoriaSelect.value,
        fecha: new Date().toLocaleDateString(),
        fechaISO: new Date().toISOString() // Para cálculos precisos
    };

    datosUsuario.push(nuevoMov);
    localStorage.setItem(`datos_${usuarioActivo}`, JSON.stringify(datosUsuario));
    
    showToast("¡Movimiento registrado!");
    formulario.reset();
    actualizarCategorias();
    actualizarInterfaz();
});

function eliminar(index) {
    datosUsuario.splice(index, 1);
    localStorage.setItem(`datos_${usuarioActivo}`, JSON.stringify(datosUsuario));
    actualizarInterfaz();
}

function actualizarInterfaz() {
    const historial = document.getElementById("historial");
    historial.innerHTML = "";
    
    let totalIngresos = 0;
    let totalGastos = 0;
    
    // Variables para resumen temporal
    const hoy = new Date();
    let gastoHoy = 0, gastoSemana = 0, gastoMes = 0;

    datosUsuario.forEach((d, i) => {
        const fechaMov = new Date(d.fechaISO || new Date());
        
        if (d.tipo === "ingreso") {
            totalIngresos += d.monto;
        } else {
            totalGastos += d.monto;
            
            // Lógica de filtrado temporal
            const diffDias = (hoy - fechaMov) / (1000 * 60 * 60 * 24);
            if (fechaMov.toDateString() === hoy.toDateString()) gastoHoy += d.monto;
            if (diffDias <= 7) gastoSemana += d.monto;
            if (fechaMov.getMonth() === hoy.getMonth() && fechaMov.getFullYear() === hoy.getFullYear()) {
                gastoMes += d.monto;
            }
        }

        const li = document.createElement("li");
        li.innerHTML = `
            <div>
                <strong>${d.descripcion}</strong><br>
                <small>${d.categoria} - ${d.fecha}</small>
            </div>
            <div style="text-align: right">
                <span class="${d.tipo}">${d.tipo === 'ingreso' ? '+' : '-'}${money(d.monto)}</span>
                <button class="eliminar" onclick="eliminar(${i})">×</button>
            </div>
        `;
        historial.appendChild(li);
    });

    // Actualizar Panel
    const balance = totalIngresos - totalGastos;
    document.getElementById("ingresos").textContent = money(totalIngresos);
    document.getElementById("gastos").textContent = money(totalGastos);
    document.getElementById("balance").textContent = money(balance);
    document.getElementById("balance").style.color = balance < 0 ? "#ef4444" : "#10b981";

    // Actualizar Resumen Temporal
    document.getElementById("gasto-hoy").textContent = money(gastoHoy);
    document.getElementById("gasto-semana").textContent = money(gastoSemana);
    document.getElementById("gasto-mes").textContent = money(gastoMes);

    const porc = (totalGastos / totalIngresos) * 100 || 0;
    document.getElementById("porcentaje").textContent = `${porc.toFixed(1)}% de tus ingresos gastados`;

    dibujarGrafica(totalIngresos, totalGastos);
}

function money(n) {
    return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });
}

function dibujarGrafica(ing, gas) {
    const ctx = document.getElementById("grafica").getContext("2d");
    if (chart) chart.destroy();

    const tieneDatos = ing > 0 || gas > 0;
    
    chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: tieneDatos ? ['Ingresos', 'Gastos'] : ['Sin datos'],
            datasets: [{
                data: tieneDatos ? [ing, gas] : [1],
                backgroundColor: tieneDatos ? ['#10b981', '#ef4444'] : ['#333'],
                borderColor: '#1a1100',
                borderWidth: 2
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#cbd5e1' } }
            }
        }
    });
}

function showToast(msj) {
    const t = document.getElementById("toast");
    t.textContent = msj;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2000);
}

// Inicializar
actualizarCategorias();