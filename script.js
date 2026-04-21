// Referencias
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
    ingreso: ["Sueldo", "Ventas", "Inversiones", "Regalo"],
    gasto: ["Comida", "Transporte", "Entretenimiento", "Salud", "Hogar"]
};

//  SISTEMA DE ACCESO 

function registrar() {
    const user = document.getElementById("usuario").value;
    const pass = document.getElementById("clave").value;

    if (!user || !pass) return alert("Ingresa usuario y contraseña");
    if (usuarios.find(u => u.user === user)) return alert("El usuario ya existe");

    usuarios.push({ user, pass });
    localStorage.setItem("usuarios", JSON.stringify(usuarios));
    alert("¡Usuario registrado con éxito! Ya puedes entrar.");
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
        
        // Cargar solo los datos de este usuario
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
    if (chart) chart.destroy();
}

//  LÓGICA DE NEGOCIO 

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

    // Validación: No permitir gastos si no hay ingresos acumulados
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
        fecha: new Date().toLocaleDateString()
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

    datosUsuario.forEach((d, i) => {
        if (d.tipo === "ingreso") totalIngresos += d.monto;
        else totalGastos += d.monto;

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

    const balance = totalIngresos - totalGastos;
    document.getElementById("ingresos").textContent = money(totalIngresos);
    document.getElementById("gastos").textContent = money(totalGastos);
    document.getElementById("balance").textContent = money(balance);
    document.getElementById("balance").style.color = balance < 0 ? "#ef4444" : "#10b981";

    const porc = (totalGastos / totalIngresos) * 100 || 0;
    document.getElementById("porcentaje").textContent = `${porc.toFixed(1)}% de tus ingresos gastados`;

    dibujarGrafica(balance, totalGastos);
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
            labels: tieneDatos ? ['balance', 'Gastos'] : ['Sin datos'],
            datasets: [{
                data: tieneDatos ? [ing, gas] : [1],
                backgroundColor: tieneDatos ? ['#10b981', '#ef4444'] : ['#333'],
                borderColor: '#1a0033',
                borderWidth: 2,
                hoverOffset: 10
            }]
        },
        options: {
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#cbd5e1', padding: 20 }
                },
                tooltip: {
                    enabled: tieneDatos,
                    callbacks: {
                        label: (c) => ` ${c.label}: ${money(c.raw)}`
                    }
                }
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

// Iniciar categorías por defecto
actualizarCategorias();