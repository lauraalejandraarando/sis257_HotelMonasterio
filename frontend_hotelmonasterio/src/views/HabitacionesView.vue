
<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  BedDouble,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Save,
  RefreshCw,
  Users,
  CheckCircle2,
  AlertCircle
} from 'lucide-vue-next'

import { useHotelStore } from '../stores/hotelStore'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const hotelStore = useHotelStore()

const habitaciones = ref([])
const tiposHabitacion = ref([])
const cargando = ref(false)
const guardando = ref(false)
const modalAbierto = ref(false)

// MODIFICADO POR BRAYAN: Registro automatico con categorias fijas por numero.
const modalAutomaticoAbierto = ref(false)
const pisoAutomatico = ref(1)
const habitacionesSeleccionadas = ref([])
const guardandoAutomatico = ref(false)

const distribucionFija = [
  {
    nombre: 'Simple',
    imagen: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Doble',
    imagen: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Triple',
    imagen: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Matrimonial',
    imagen: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Suite',
    imagen: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Presidencial',
    imagen: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Familiar',
    imagen: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Ejecutiva',
    imagen: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=800&q=85'
  },
  {
    nombre: 'Junior Suite',
    imagen: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=85'
  }
]

const numerosAutomaticos = computed(() =>
  Array.from({ length: 9 }, (_, i) => `${pisoAutomatico.value}0${i + 1}`)
)

function normalizarNombreTipo(nombre) {
  return String(nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function tipoFijoDe(numero) {
  const posicion = Number(String(numero).slice(-1)) - 1
  return distribucionFija[posicion] || null
}

function tipoRegistradoDe(numero) {
  const fijo = tipoFijoDe(numero)
  if (!fijo) return null

  return tiposHabitacion.value.find(tipo =>
    tipo.activo &&
    normalizarNombreTipo(tipo.nombre) === normalizarNombreTipo(fijo.nombre)
  ) || null
}

// MODIFICADO POR BRAYAN: Las habitaciones inactivas no bloquean nuevos registros.
function habitacionYaExiste(numero) {
  return habitaciones.value.some(h =>
    String(h.numero).trim() === String(numero) &&
    String(h.estado).toLowerCase() !== 'inactiva'
  )
}

function abrirRegistroAutomatico() {
  limpiarMensajes()
  pisoAutomatico.value = 1
  habitacionesSeleccionadas.value = []
  modalAutomaticoAbierto.value = true
}

function cerrarRegistroAutomatico() {
  if (!guardandoAutomatico.value) {
    modalAutomaticoAbierto.value = false
  }
}

function alternarHabitacion(numero) {
  if (habitacionYaExiste(numero) || !tipoRegistradoDe(numero)) return

  const seleccionadas = habitacionesSeleccionadas.value

  habitacionesSeleccionadas.value = seleccionadas.includes(numero)
    ? seleccionadas.filter(n => n !== numero)
    : [...seleccionadas, numero]
}

const seleccionAutomaticaValida = computed(() =>
  habitacionesSeleccionadas.value.length > 0 &&
  habitacionesSeleccionadas.value.every(numero => tipoRegistradoDe(numero))
)

async function registrarHabitacionesAutomaticas() {
  limpiarMensajes()

  if (!habitacionesSeleccionadas.value.length) {
    error.value = 'Selecciona al menos una habitacion.'
    return
  }

  const pendientes = habitacionesSeleccionadas.value.map(numero => ({
    numero,
    tipo: tipoRegistradoDe(numero)
  }))

  const faltantes = pendientes.filter(item => !item.tipo)

  if (faltantes.length) {
    error.value = `Faltan tipos activos en el catalogo: ${faltantes.map(item => tipoFijoDe(item.numero)?.nombre).join(', ')}. No se registro ninguna habitacion.`
    return
  }

  guardandoAutomatico.value = true
  let registradas = 0
  const fallidas = []

  try {
    for (const item of pendientes) {
      if (habitacionYaExiste(item.numero)) continue

      try {
        await solicitud('/habitaciones', {
          method: 'POST',
          body: JSON.stringify({
            numero: item.numero,
            piso: pisoAutomatico.value,
            tipoHabitacionId: Number(item.tipo.id),
            observaciones: null
          })
        })

        registradas++
      } catch (e) {
        fallidas.push(`${item.numero}: ${e.message}`)
      }
    }

    await cargarDatos()

    if (fallidas.length) {
      mensaje.value = `Se registraron ${registradas}. No se pudieron registrar: ${fallidas.join(' | ')}`
    } else {
      mensaje.value = `Correcto: se registraron ${registradas} habitaciones con sus categorias fijas.`
      modalAutomaticoAbierto.value = false
      habitacionesSeleccionadas.value = []
    }
  } catch (e) {
    error.value = e.message || 'No se pudieron registrar las habitaciones.'
  } finally {
    guardandoAutomatico.value = false
  }
}const editando = ref(false)
const busqueda = ref('')
const filtroEstado = ref('todos')
const mensaje = ref('')
const error = ref('')
let temporizadorNotificacion = null

watch([mensaje, error], ([nuevoMensaje, nuevoError]) => {
  if (temporizadorNotificacion) {
    clearTimeout(temporizadorNotificacion)
    temporizadorNotificacion = null
  }

  if (nuevoMensaje || nuevoError) {
    temporizadorNotificacion = setTimeout(() => {
      mensaje.value = ''
      error.value = ''
      temporizadorNotificacion = null
    }, 10000)
  }
}, { flush: 'sync' })

const formularioInicial = () => ({
  numero: '',
  piso: 1,
  estado: 'disponible',
  observaciones: '',
  tipoHabitacionId: ''
})

const formulario = ref(formularioInicial())
const habitacionId = ref(null)

const tiposActivos = computed(() =>
  tiposHabitacion.value.filter(tipo => tipo.activo)
)

const habitacionesFiltradas = computed(() => {
  return habitaciones.value.filter(habitacion => {
    const texto = busqueda.value.toLowerCase().trim()

    const coincideBusqueda =
      String(habitacion.numero).toLowerCase().includes(texto) ||
      String(habitacion.piso).includes(texto) ||
      (habitacion.tipoHabitacion?.nombre || '').toLowerCase().includes(texto)

    const coincideEstado =
      (filtroEstado.value === 'todos' && habitacion.estado !== 'inactiva') ||
      habitacion.estado === filtroEstado.value

    return coincideBusqueda && coincideEstado
  })
})

const disponibles = computed(() =>
  habitaciones.value.filter(h => h.estado === 'disponible').length
)

const ocupadas = computed(() =>
  habitaciones.value.filter(h => h.estado === 'ocupada').length
)

const totalHabitaciones = computed(() => habitaciones.value.length)

function limpiarMensajes() {
  mensaje.value = ''
  error.value = ''
}

// Todas las solicitudes incluyen el token de autenticaciÃ³n.
async function solicitud(url, opciones = {}) {
  const respuesta = await fetch(`${API}${url}`, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      ...(hotelStore.token
        ? { Authorization: `Bearer ${hotelStore.token}` }
        : {}),
      ...(opciones.headers || {})
    }
  })

  const texto = await respuesta.text()
  let datos = null

  if (texto) {
    try {
      datos = JSON.parse(texto)
    } catch {
      datos = texto
    }
  }

  if (!respuesta.ok) {
    const detalle = Array.isArray(datos?.message)
      ? datos.message.join(', ')
      : datos?.message || datos?.error

    throw new Error(
      detalle || 'OcurriÃ³ un error en la solicitud.'
    )
  }

  return datos
}

async function cargarDatos() {
  cargando.value = true
  limpiarMensajes()

  try {
    const [listaHabitaciones, listaTipos] = await Promise.all([
      solicitud('/habitaciones'),
      solicitud('/tipos-habitacion')
    ])

    habitaciones.value = Array.isArray(listaHabitaciones)
      ? listaHabitaciones
      : []

    tiposHabitacion.value = Array.isArray(listaTipos)
      ? listaTipos
      : []
  } catch (e) {
    console.error('Error al cargar habitaciones:', e)
    error.value = e.message ||
      'No se pudieron cargar los datos. Comprueba que el backend estÃ© funcionando.'
  } finally {
    cargando.value = false
  }
}

function abrirNuevo() {
  limpiarMensajes()
  editando.value = false
  habitacionId.value = null
  formulario.value = formularioInicial()
  modalAbierto.value = true
}

function abrirEdicion(habitacion) {
  limpiarMensajes()
  editando.value = true
  habitacionId.value = habitacion.id

  formulario.value = {
    numero: habitacion.numero,
    piso: habitacion.piso,
    estado: ['disponible', 'ocupada', 'reservada'].includes(habitacion.estado)
      ? habitacion.estado
      : 'disponible',
    observaciones: habitacion.observaciones || '',
    tipoHabitacionId: habitacion.tipoHabitacion?.id || ''
  }

  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
  formulario.value = formularioInicial()
  habitacionId.value = null
}

// MODIFICADO POR BRAYAN: Validaciones y control del estado inicial.
async function guardarHabitacion() {
  limpiarMensajes()

  const numero = String(formulario.value.numero || '').trim()
  const pisoTexto = String(formulario.value.piso ?? '').trim()
  const piso = Number(pisoTexto)

  if (!numero) {
    error.value = 'Debes ingresar el nÃºmero de habitaciÃ³n.'
    return
  }

  if (!pisoTexto || !Number.isInteger(piso) || piso < 0) {
    error.value = 'El piso debe ser un nÃºmero entero igual o mayor a cero.'
    return
  }

  if (!formulario.value.tipoHabitacionId) {
    error.value = 'Debes seleccionar un tipo de habitaciÃ³n.'
    return
  }

  const estabaEditando = editando.value
  const idActual = habitacionId.value

  // MODIFICADO POR BRAYAN: Ignorar habitaciones inactivas al validar números.
  const numeroDuplicado = habitaciones.value.some(habitacion =>
    String(habitacion.numero).trim().toLowerCase() === numero.toLowerCase() &&
    Number(habitacion.id) !== Number(idActual) &&
    String(habitacion.estado).toLowerCase() !== 'inactiva'
  )

  if (numeroDuplicado) {
    error.value = 'Ya existe una habitaciÃ³n con ese nÃºmero.'
    return
  }

  const datos = {
    numero,
    piso,
    observaciones: formulario.value.observaciones.trim() || null,
    tipoHabitacionId: Number(formulario.value.tipoHabitacionId)
  }

  if (estabaEditando) {
    datos.estado = formulario.value.estado
  }

  guardando.value = true

  try {
    if (estabaEditando) {
      await solicitud(`/habitaciones/${idActual}`, {
        method: 'PATCH',
        body: JSON.stringify(datos)
      })
    } else {
      await solicitud('/habitaciones', {
        method: 'POST',
        body: JSON.stringify(datos)
      })
    }

    cerrarModal()
    await cargarDatos()

    mensaje.value = estabaEditando
      ? 'HabitaciÃ³n actualizada correctamente.'
      : 'HabitaciÃ³n registrada correctamente.'
  } catch (e) {
    console.error('Error al guardar habitaciÃ³n:', e)
    error.value = e.message || 'No se pudo guardar la habitaciÃ³n.'
  } finally {
    guardando.value = false
  }
}
async function eliminarHabitacion(habitacion) {
  const confirmar = window.confirm(
    `Â¿EstÃ¡s seguro de eliminar la habitaciÃ³n ${habitacion.numero}?`
  )

  if (!confirmar) return

  limpiarMensajes()

  try {
    await solicitud(`/habitaciones/${habitacion.id}`, {
      method: 'DELETE'
    })

    await cargarDatos()
    mensaje.value = 'HabitaciÃ³n eliminada correctamente.'
  } catch (e) {
    console.error('Error al eliminar habitaciÃ³n:', e)
    error.value = e.message || 'No se pudo eliminar la habitaciÃ³n.'
  }
}

function formatoPrecio(precio) {
  return new Intl.NumberFormat('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(precio || 0))
}

function nombreEstado(estado) {
  const nombres = {
    disponible: 'Disponible',
    ocupada: 'Ocupada',
    reservada: 'Reservada'
  }

  return nombres[estado] || estado
}

onMounted(cargarDatos)
</script>

<template>
  <section class="habitaciones-page">

    <div class="page-heading">
      <div class="heading-icon">
        <BedDouble :size="30" />
      </div>

      <div class="heading-text">
        <span class="eyebrow">HOTEL MONASTERIO Â· SUCRE</span>
        <h1>Habitaciones</h1>
        <p>AdministraciÃ³n y control de las habitaciones del hotel.</p>
      </div>

      <div class="heading-actions">
        <button class="btn-secondary" @click="abrirRegistroAutomatico">
          <BedDouble :size="17" />
          Registro por piso
        </button>
        <button class="btn-primary" @click="abrirNuevo">
          <Plus :size="18" />
          Nueva habitación
        </button>
      </div>
    </div>

    <div class="summary-grid">
      <article class="summary-card">
        <div class="summary-icon blue">
          <BedDouble :size="21" />
        </div>
        <div>
          <span>Total de habitaciones</span>
          <strong>{{ totalHabitaciones }}</strong>
        </div>
      </article>

      <article class="summary-card">
        <div class="summary-icon green">
          <CheckCircle2 :size="21" />
        </div>
        <div>
          <span>Disponibles</span>
          <strong>{{ disponibles }}</strong>
        </div>
      </article>

      <article class="summary-card">
        <div class="summary-icon gold">
          <Users :size="21" />
        </div>
        <div>
          <span>Ocupadas</span>
          <strong>{{ ocupadas }}</strong>
        </div>
      </article>
    </div>

    <Transition name="toast">
      <div
        v-if="mensaje || error"
        class="toast-notification"
        :class="error ? 'error' : 'success'"
        role="alert"
        aria-live="assertive"
      >
        <div class="toast-icon">
          <CheckCircle2 v-if="!error" :size="25" />
          <AlertCircle v-else :size="25" />
        </div>
        <div class="toast-content">
          <strong>{{ error ? 'No se pudo completar' : 'Â¡OperaciÃ³n exitosa!' }}</strong>
          <span>{{ error || mensaje }}</span>
        </div>
        <button type="button" class="toast-close" aria-label="Cerrar notificaciÃ³n" @click="limpiarMensajes">Ã—</button>
      </div>
    </Transition>

<section class="table-card">

      <div class="table-heading">
        <div>
          <h2>Listado de habitaciones</h2>
          <p>Consulta y administra las habitaciones registradas.</p>
        </div>

        <button
          class="refresh-button"
          @click="cargarDatos"
          :disabled="cargando"
          title="Actualizar listado"
        >
          <RefreshCw :size="17" :class="{ girando: cargando }" />
        </button>
      </div>

      <div class="filters">
        <div class="search-box">
          <Search :size="18" />
          <input
            v-model="busqueda"
            type="text"
            placeholder="Buscar por nÃºmero, piso o tipo..."
          />
        </div>

        <select v-model="filtroEstado">
          <option value="todos">Habitaciones activas</option>
          <option value="inactiva">Inactivas</option>
          <option value="disponible">Disponible</option>
          <option value="ocupada">Ocupada</option>
          <option value="reservada">Reservada</option>
        </select>
      </div>

      <div v-if="cargando" class="empty-state">
        <RefreshCw :size="28" class="girando" />
        <p>Cargando habitaciones...</p>
      </div>

      <div v-else-if="habitacionesFiltradas.length === 0" class="empty-state">
        <BedDouble :size="34" />
        <h3>No hay habitaciones para mostrar</h3>
        <p>
          Registra una habitaciÃ³n o modifica los filtros de bÃºsqueda.
        </p>
        <button class="btn-primary small" @click="abrirNuevo">
          <Plus :size="16" />
          Registrar habitaciÃ³n
        </button>
      </div>

      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>NÃšMERO</th>
              <th>PISO</th>
              <th>TIPO DE HABITACIÃ“N</th>
              <th>CAPACIDAD</th>
              <th>PRECIO / NOCHE</th>
              <th>ESTADO</th>
              <th>ACCIONES</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="habitacion in habitacionesFiltradas" :key="habitacion.id">
              <td>
                <strong class="room-number">
                  {{ habitacion.numero }}
                </strong>
              </td>

              <td>{{ habitacion.piso }}</td>

              <td>
                {{ habitacion.tipoHabitacion?.nombre || 'Sin tipo' }}
              </td>

              <td>
                {{ habitacion.tipoHabitacion?.capacidad || 'â€”' }}
                {{ habitacion.tipoHabitacion?.capacidad === 1 ? 'huÃ©sped' : 'huÃ©spedes' }}
              </td>

              <td class="price">
                Bs {{ formatoPrecio(habitacion.tipoHabitacion?.precioNoche) }}
              </td>

              <td>
                <span
                  class="status"
                  :class="habitacion.estado"
                >
                  {{ nombreEstado(habitacion.estado) }}
                </span>
              </td>

              <td>
                <div class="actions">
                  <button
                    class="action-button edit"
                    title="Editar habitaciÃ³n"
                    @click="abrirEdicion(habitacion)"
                  >
                    <Pencil :size="16" />
                  </button>

                  <button
                    class="action-button delete"
                    title="Eliminar habitaciÃ³n"
                    @click="eliminarHabitacion(habitacion)"
                  >
                    <Trash2 :size="16" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer">
        Mostrando {{ habitacionesFiltradas.length }}
        de {{ totalHabitaciones }} habitaciones
      </div>
    </section>

    <div v-if="modalAbierto" class="modal-overlay" @click.self="cerrarModal">
      <section class="modal">

        <div class="modal-header">
          <div>
            <span class="eyebrow">HOTEL MONASTERIO</span>
            <h2>{{ editando ? 'Editar habitaciÃ³n' : 'Registrar habitaciÃ³n' }}</h2>
            <p>
              {{ editando ? 'Modifica la informaciÃ³n de la habitaciÃ³n.' : 'Completa los datos para registrar una nueva habitaciÃ³n.' }}
            </p>
          </div>

          <button class="close-button" @click="cerrarModal">
            <X :size="20" />
          </button>
        </div>

        

        <form @submit.prevent="guardarHabitacion">

          <div class="form-grid">
            <div class="form-field">
              <label>NÃºmero de habitaciÃ³n *</label>
              <input
                v-model="formulario.numero"
                type="text"
                maxlength="20"
                placeholder="Ej. 101"
                required
              />
            </div>

            <div class="form-field">
              <label>Piso *</label>
              <input
                v-model.number="formulario.piso"
                type="number"
                min="0"
                required
              />
            </div>

            <div class="form-field full">
              <label>Tipo de habitaciÃ³n *</label>
              <select
                v-model="formulario.tipoHabitacionId"
                required
              >
                <option value="" disabled>Selecciona un tipo de habitaciÃ³n</option>
                <option
                  v-for="tipo in tiposActivos"
                  :key="tipo.id"
                  :value="tipo.id"
                >
                  {{ tipo.nombre }} Â· {{ tipo.capacidad }} huÃ©sped(es) Â· Bs {{ formatoPrecio(tipo.precioNoche) }}
                </option>
              </select>

              <span v-if="tiposActivos.length === 0" class="field-help">
                No hay tipos de habitaciÃ³n activos registrados.
              </span>
            </div>

            <div v-if="editando" class="form-field">
              <label>Estado *</label>
              <select v-model="formulario.estado" required>
                <option value="disponible">Disponible</option>
                <option value="ocupada">Ocupada</option>
                <option value="reservada">Reservada</option>
              </select>
            </div>

            <div class="form-field full">
              <label>Observaciones</label>
              <textarea
                v-model="formulario.observaciones"
                rows="3"
                placeholder="InformaciÃ³n adicional de la habitaciÃ³n..."
              ></textarea>
            </div>
          </div>

          <div class="modal-actions">
            <button
              type="button"
              class="btn-secondary"
              @click="cerrarModal"
              :disabled="guardando"
            >
              Cancelar
            </button>

            <button
              type="submit"
              class="btn-primary"
              :disabled="guardando || tiposActivos.length === 0"
            >
              <Save :size="17" />
              {{ guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Registrar habitaciÃ³n' }}
            </button>
          </div>

        </form>
      </section>
    </div>


    <!-- MODIFICADO POR BRAYAN: Plano visual de habitaciones por piso -->
    <div
      v-if="modalAutomaticoAbierto"
      class="modal-overlay"
      @click.self="cerrarRegistroAutomatico"
    >
      <section class="modal modal-automatico">
        <div class="automatic-header">
          <div>
            <span class="eyebrow">HOTEL MONASTERIO · SUCRE</span>
            <h2>Distribución de habitaciones</h2>
            <p>Cada habitación tiene una categoría fija según su número.</p>
          </div>
          <button class="close-button" @click="cerrarRegistroAutomatico">
            <X :size="20" />
          </button>
        </div>

        <div class="automatic-floor">
          <label for="piso-automatico">Selecciona el piso</label>
          <select
            id="piso-automatico"
            v-model.number="pisoAutomatico"
            @change="habitacionesSeleccionadas = []"
          >
            <option :value="1">Primer piso · 101–109</option>
            <option :value="2">Segundo piso · 201–209</option>
            <option :value="3">Tercer piso · 301–309</option>
            <option :value="4">Cuarto piso · 401–409</option>
          </select>
        </div>

        <div class="automatic-legend">
          <span><i class="legend-dot available"></i> Disponible para registrar</span>
          <span><i class="legend-dot selected"></i> Seleccionada</span>
          <span><i class="legend-dot registered"></i> Ya registrada</span>
        </div>

        <div class="automatic-room-grid">
          <button
            v-for="numero in numerosAutomaticos"
            :key="numero"
            type="button"
            class="automatic-room-card"
            :class="{
              selected: habitacionesSeleccionadas.includes(numero),
              registered: habitacionYaExiste(numero),
              missing: !tipoRegistradoDe(numero)
            }"
            :disabled="habitacionYaExiste(numero) || !tipoRegistradoDe(numero)"
            @click="alternarHabitacion(numero)"
          >
            <div class="room-photo">
              <img
                v-if="tipoFijoDe(numero)"
                :src="tipoFijoDe(numero).imagen"
                :alt="tipoFijoDe(numero).nombre"
                loading="lazy"
              />
              <span v-if="habitacionesSeleccionadas.includes(numero)" class="room-check">
                <CheckCircle2 :size="20" />
              </span>
              <span v-if="habitacionYaExiste(numero)" class="room-status-badge">
                Registrada
              </span>
              <span v-else-if="!tipoRegistradoDe(numero)" class="room-status-badge missing-badge">
                Falta tipo
              </span>
            </div>

            <div class="room-card-info">
              <div class="room-card-top">
                <strong class="room-number">{{ numero }}</strong>
                <span class="room-floor-label">PISO {{ pisoAutomatico }}</span>
              </div>

              <h3>{{ tipoFijoDe(numero)?.nombre }}</h3>

              <template v-if="tipoRegistradoDe(numero)">
                <div class="room-detail">
                  <Users :size="14" />
                  <span>{{ tipoRegistradoDe(numero).capacidad }} huésped(es)</span>
                </div>
                <div class="room-detail">
                  <span class="room-bath-label">Baño</span>
                  <span>{{ tipoRegistradoDe(numero).tipoBano }}</span>
                </div>
                <div class="room-price">
                  Bs {{ formatoPrecio(tipoRegistradoDe(numero).precioNoche) }}
                  <small>/ noche</small>
                </div>
              </template>

              <p v-else class="room-missing-text">
                Registra este tipo en el catálogo para habilitar la habitación.
              </p>

              <span
                v-if="habitacionYaExiste(numero)"
                class="room-footer registered-text"
              >
                <CheckCircle2 :size="14" /> Habitación existente
              </span>
              <span
                v-else-if="habitacionesSeleccionadas.includes(numero)"
                class="room-footer selected-text"
              >
                <CheckCircle2 :size="14" /> Seleccionada
              </span>
              <span v-else class="room-footer">
                <Plus :size="14" /> Tocar para seleccionar
              </span>
            </div>
          </button>
        </div>

        <div class="automatic-bottom">
          <div class="automatic-selection-count">
            <strong>{{ habitacionesSeleccionadas.length }}</strong>
            <span>habitaciones seleccionadas</span>
          </div>

          <div class="modal-actions">
            <button
              type="button"
              class="btn-secondary"
              @click="cerrarRegistroAutomatico"
              :disabled="guardandoAutomatico"
            >
              Cancelar
            </button>
            <button
              type="button"
              class="btn-primary"
              @click="registrarHabitacionesAutomaticas"
              :disabled="guardandoAutomatico || !seleccionAutomaticaValida"
            >
              <Save :size="17" />
              {{ guardandoAutomatico ? 'Registrando...' : `Registrar ${habitacionesSeleccionadas.length} habitación(es)` }}
            </button>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.habitaciones-page {
  color: #071827;
}

.page-heading {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 28px;
}

.heading-icon {
  width: 65px;
  height: 65px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  color: #00FF66;
  background: #071827;
  border: 1px solid rgba(0,255,102,0.35);
  border-radius: 14px;
}

.heading-text {
  flex: 1;
}

.eyebrow {
  color: #B08D57;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
}

.page-heading h1 {
  font-family: 'Playfair Display', serif;
  font-size: 27px;
  margin: 5px 0;
}

.page-heading p {
  color: #718078;
  font-size: 13px;
  margin: 0;
}

.btn-primary,
.btn-secondary {
  min-height: 42px;
  padding: 0 17px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.btn-primary {
  background: #071827;
  color: #00FF66;
  border: 1px solid #071827;
}

.btn-primary:hover {
  background: #0d3028;
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.btn-primary.small {
  min-height: 36px;
  margin-top: 10px;
}

.btn-secondary {
  background: white;
  border: 1px solid rgba(7,24,39,0.18);
  color: #071827;
}

.btn-secondary:hover {
  background: #eef3ef;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 22px;
}

.summary-card {
  min-height: 94px;
  background: rgba(255,255,255,0.82);
  border: 1px solid rgba(7,24,39,0.11);
  border-radius: 13px;
  padding: 17px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 5px 18px rgba(7,24,39,0.035);
}

.summary-icon {
  width: 43px;
  height: 43px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 11px;
}

.summary-icon.blue {
  background: #071827;
  color: #00FF66;
}

.summary-icon.green {
  background: #E3F5E9;
  color: #16834C;
}

.summary-icon.gold {
  background: #F4EBDD;
  color: #9A753F;
}

.summary-card span,
.summary-card strong {
  display: block;
}

.summary-card span {
  color: #718078;
  font-size: 11px;
}

.summary-card strong {
  color: #071827;
  font-size: 23px;
  margin-top: 4px;
}

.table-card {
  background: rgba(255,255,255,0.84);
  border: 1px solid rgba(7,24,39,0.12);
  border-radius: 15px;
  overflow: hidden;
  box-shadow: 0 7px 25px rgba(7,24,39,0.035);
}

.table-heading {
  padding: 21px 23px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #edf0ed;
}

.table-heading h2 {
  font-family: 'Playfair Display', serif;
  font-size: 18px;
  margin: 0 0 5px;
}

.table-heading p {
  color: #718078;
  font-size: 11px;
  margin: 0;
}

.refresh-button,
.close-button {
  width: 37px;
  height: 37px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: white;
  border: 1px solid rgba(7,24,39,0.15);
  color: #071827;
  cursor: pointer;
}

.refresh-button:hover,
.close-button:hover {
  background: #edf5ef;
  color: #008C43;
}

.filters {
  display: flex;
  gap: 12px;
  padding: 17px 22px;
}

.search-box {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 41px;
  padding: 0 12px;
  background: #F7F8F5;
  border: 1px solid rgba(7,24,39,0.13);
  border-radius: 8px;
  color: #718078;
}

.search-box input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 11px;
  color: #071827;
}

.filters select,
.form-field select,
.form-field input,
.form-field textarea {
  font-family: inherit;
  font-size: 12px;
  color: #071827;
  background: white;
  border: 1px solid rgba(7,24,39,0.17);
  border-radius: 8px;
  outline: none;
}

.filters select {
  min-width: 170px;
  padding: 0 10px;
}

.form-field input:focus,
.form-field select:focus,
.form-field textarea:focus,
.filters select:focus,
.search-box:focus-within {
  border-color: #00A84B;
  box-shadow: 0 0 0 3px rgba(0,255,102,0.09);
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

thead {
  background: #F3F5F0;
}

th {
  padding: 13px 15px;
  text-align: left;
  color: #718078;
  font-size: 9px;
  letter-spacing: 0.7px;
  font-weight: 800;
}

td {
  padding: 15px;
  border-bottom: 1px solid #edf0ed;
  font-size: 11px;
  color: #405249;
}

tbody tr:hover {
  background: rgba(0,255,102,0.035);
}

.room-number {
  color: #071827;
  font-size: 12px;
}

.price {
  font-weight: 700;
  color: #071827;
}

.status {
  display: inline-flex;
  align-items: center;
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
}

.status.disponible {
  background: #E3F5E9;
  color: #16834C;
}

.status.ocupada {
  background: #F4EBDD;
  color: #956C2F;
}

.status.reservada {
  background: #E8F2F8;
  color: #285C79;
}

.actions {
  display: flex;
  gap: 7px;
}

.action-button {
  width: 31px;
  height: 31px;
  border-radius: 7px;
  display: grid;
  place-items: center;
  cursor: pointer;
  background: white;
  transition: 0.2s;
}

.action-button.edit {
  border: 1px solid #DCE7ED;
  color: #285C79;
}

.action-button.edit:hover {
  background: #E8F2F8;
}

.action-button.delete {
  border: 1px solid #F2DADA;
  color: #B33A3A;
}

.action-button.delete:hover {
  background: #FFF0F0;
}

.table-footer {
  padding: 13px 22px;
  font-size: 10px;
  color: #718078;
  border-top: 1px solid #edf0ed;
}

.empty-state {
  min-height: 230px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #718078;
  padding: 25px;
}

.empty-state h3 {
  font-family: 'Playfair Display', serif;
  color: #071827;
  font-size: 17px;
  margin: 12px 0 5px;
}

.empty-state p {
  font-size: 11px;
}

.toast-notification {
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 3000;
  width: min(410px, calc(100vw - 32px));
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 16px;
  border-radius: 13px;
  background: #ffffff;
  box-shadow: 0 12px 35px rgba(0, 0, 0, 0.16);
  border: 1px solid #e8eeee;
}

.toast-notification.success { border-left: 5px solid #16a34a; }
.toast-notification.error { border-left: 5px solid #dc2626; }
.toast-icon { flex-shrink: 0; display: flex; align-items: center; }
.toast-notification.success .toast-icon { color: #16a34a; }
.toast-notification.error .toast-icon { color: #dc2626; }

.toast-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toast-content strong { color: #172b35; font-size: 14px; }
.toast-content span { color: #596970; font-size: 13px; line-height: 1.45; }

.toast-close {
  border: none;
  background: transparent;
  color: #829097;
  font-size: 23px;
  cursor: pointer;
  padding: 2px 5px;
  align-self: flex-start;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(25px);
}

@media (max-width: 600px) {
  .toast-notification {
    top: 12px;
    right: 12px;
    width: calc(100vw - 24px);
  }
}
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  padding: 20px;
  display: grid;
  place-items: center;
  background: rgba(4,16,25,0.65);
  backdrop-filter: blur(5px);
}

.modal {
  width: min(100%, 570px);
  max-height: 90vh;
  overflow-y: auto;
  background: #FDFDFC;
  border-radius: 16px;
  box-shadow: 0 20px 70px rgba(0,0,0,0.25);
  padding: 25px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 24px;
}

.modal-header h2 {
  font-family: 'Playfair Display', serif;
  color: #071827;
  font-size: 22px;
  margin: 6px 0;
}

.modal-header p {
  font-size: 11px;
  color: #718078;
  margin: 0;
}

.modal-alert {
  margin-bottom: 18px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 17px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.form-field.full {
  grid-column: 1 / -1;
}

.form-field label {
  font-size: 11px;
  font-weight: 700;
  color: #263B32;
}

.form-field input,
.form-field select {
  height: 42px;
  padding: 0 11px;
}

.form-field textarea {
  padding: 11px;
  resize: vertical;
}

.field-help {
  color: #A66A19;
  font-size: 10px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 25px;
  padding-top: 18px;
  border-top: 1px solid #edf0ed;
}

.girando {
  animation: girar 1s linear infinite;
}

@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 850px) {
  .summary-grid {
    gap: 10px;
  }

  .summary-card {
    padding: 12px;
  }
}

@media (max-width: 650px) {
  .page-heading {
    flex-wrap: wrap;
  }

  .page-heading .btn-primary {
    width: 100%;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .filters {
    flex-direction: column;
  }

  .filters select {
    height: 40px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-field.full {
    grid-column: auto;
  }

  .modal {
    padding: 19px;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions button {
    width: 100%;
  }
}

/* MODIFICADO POR BRAYAN: Diseño visual del registro fijo por piso */
.modal-automatico {
  width: min(1080px, 96vw);
  max-width: 1080px;
  max-height: 92vh;
  overflow-y: auto;
  padding: 26px;
  background: #f7f8f6;
  border-radius: 20px;
}

.automatic-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 22px;
}

.automatic-header h2 {
  margin: 7px 0;
  color: #071827;
  font-size: 25px;
  font-weight: 800;
}

.automatic-header p {
  margin: 0;
  color: #718078;
  font-size: 13px;
}

.automatic-floor {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 15px 18px;
  background: white;
  border: 1px solid #e6ebe7;
  border-radius: 13px;
}

.automatic-floor label {
  color: #263b32;
  font-size: 13px;
  font-weight: 800;
}

.automatic-floor select {
  min-width: 230px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid #dce5de;
  border-radius: 9px;
  color: #071827;
  background: #fff;
  font: inherit;
}

.automatic-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin: 18px 2px;
  color: #64736b;
  font-size: 11px;
  font-weight: 600;
}

.automatic-legend span {
  display: flex;
  align-items: center;
  gap: 7px;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #b9c7bd;
}

.legend-dot.selected {
  background: #00a85a;
}

.legend-dot.registered {
  background: #718078;
}

.automatic-room-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}

.automatic-room-card {
  min-width: 0;
  padding: 0;
  overflow: hidden;
  text-align: left;
  color: #071827;
  background: white;
  border: 1px solid #e5eae6;
  border-radius: 15px;
  cursor: pointer;
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
}

.automatic-room-card:not(:disabled):hover {
  transform: translateY(-3px);
  border-color: #00a85a;
  box-shadow: 0 9px 22px rgba(7, 24, 39, .10);
}

.automatic-room-card.selected {
  border: 2px solid #00a85a;
  box-shadow: 0 0 0 3px rgba(0, 168, 90, .10);
}

.automatic-room-card.registered {
  cursor: not-allowed;
  opacity: .72;
}

.automatic-room-card.missing {
  cursor: not-allowed;
}

.room-photo {
  position: relative;
  height: 145px;
  overflow: hidden;
  background: #e7ece8;
}

.room-photo img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transition: transform .3s ease;
}

.automatic-room-card:not(.registered):hover .room-photo img {
  transform: scale(1.045);
}

.room-check {
  position: absolute;
  top: 10px;
  left: 10px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: white;
  background: #00a85a;
  border-radius: 50%;
}

.room-status-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 6px 9px;
  color: white;
  background: #52635a;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 800;
}

.missing-badge {
  background: #a66a19;
}

.room-card-info {
  padding: 13px 14px 14px;
}

.room-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.room-number {
  color: #071827;
  font-size: 20px;
  font-weight: 900;
}

.room-floor-label {
  color: #8a978f;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .8px;
}

.room-card-info h3 {
  margin: 5px 0 11px;
  color: #173b2d;
  font-size: 16px;
  font-weight: 800;
}

.room-detail {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 6px 0;
  color: #64736b;
  font-size: 11px;
}

.room-bath-label {
  font-weight: 800;
}

.room-price {
  margin-top: 12px;
  color: #98713b;
  font-size: 17px;
  font-weight: 900;
}

.room-price small {
  color: #89958d;
  font-size: 10px;
  font-weight: 500;
}

.room-footer {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 12px;
  padding-top: 10px;
  color: #7b8980;
  border-top: 1px solid #edf0ed;
  font-size: 10px;
  font-weight: 700;
}

.selected-text {
  color: #009653;
}

.registered-text {
  color: #52635a;
}

.room-missing-text {
  min-height: 45px;
  color: #a66a19;
  font-size: 11px;
  line-height: 1.5;
}

.automatic-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
  margin-top: 20px;
  padding-top: 17px;
  border-top: 1px solid #e3e9e4;
}

.automatic-selection-count {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #718078;
  font-size: 12px;
}

.automatic-selection-count strong {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  color: white;
  background: #087c4b;
  border-radius: 50%;
  font-size: 15px;
}

.automatic-bottom .modal-actions {
  margin: 0;
  padding: 0;
  border: 0;
}

@media (max-width: 700px) {
  .modal-automatico {
    padding: 17px;
  }

  .automatic-room-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .room-photo {
    height: 115px;
  }

  .room-card-info {
    padding: 10px;
  }

  .automatic-floor {
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
  }

  .automatic-floor select {
    width: 100%;
  }

  .automatic-bottom {
    align-items: stretch;
    flex-direction: column;
  }

  .automatic-bottom .modal-actions {
    flex-direction: column-reverse;
  }

  .automatic-bottom .modal-actions button {
    width: 100%;
  }
}

@media (max-width: 390px) {
  .automatic-room-grid {
    grid-template-columns: 1fr;
  }
}

/* MODIFICADO POR BRAYAN: Ajuste compacto de tabla y formularios. */

.table-wrapper {
  overflow-x: auto;
}

.table-wrapper table {
  width: 100%;
  min-width: 760px;
  border-collapse: collapse;
  white-space: normal;
}

.table-wrapper th,
.table-wrapper td {
  padding: 11px 10px;
  vertical-align: middle;
}

.table-wrapper td {
  overflow-wrap: anywhere;
}

.page-heading {
  flex-wrap: wrap;
  gap: 14px;
}

.heading-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.modal {
  width: min(100%, 680px);
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  padding: 22px;
}

.modal-header {
  margin-bottom: 17px;
}

.form-grid {
  gap: 13px;
}

.form-field {
  min-width: 0;
}

.form-field input,
.form-field select {
  width: 100%;
  min-width: 0;
  height: 39px;
}

.form-field textarea {
  width: 100%;
  min-height: 75px;
}

.modal-actions {
  margin-top: 18px;
  padding-top: 14px;
}

.modal-automatico {
  width: min(1080px, 96vw);
  max-height: calc(100vh - 24px);
  padding: 20px;
}

.automatic-header {
  margin-bottom: 14px;
}

.automatic-header h2 {
  font-size: 21px;
}

.automatic-floor {
  padding: 11px 14px;
}

.automatic-legend {
  margin: 12px 2px;
  gap: 12px;
}

.automatic-room-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 11px;
}

.room-photo {
  height: 105px;
}

.room-card-info {
  padding: 10px 11px;
}

.room-number {
  font-size: 18px;
}

.room-card-info h3 {
  font-size: 14px;
  margin-bottom: 8px;
}

.room-price {
  margin-top: 8px;
  font-size: 15px;
}

.room-footer {
  margin-top: 8px;
  padding-top: 8px;
}

@media (max-width: 750px) {
  .page-heading {
    align-items: flex-start;
  }

  .heading-actions {
    width: 100%;
  }

  .heading-actions button {
    flex: 1;
  }

  .automatic-room-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .modal {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-field.full {
    grid-column: auto;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions button {
    width: 100%;
  }

  .automatic-room-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .automatic-bottom {
    align-items: stretch;
    flex-direction: column;
  }

  .automatic-bottom .modal-actions {
    flex-direction: column-reverse;
  }

  .automatic-bottom .modal-actions button {
    width: 100%;
  }
}

@media (max-width: 390px) {
  .automatic-room-grid {
    grid-template-columns: 1fr;
  }

  .heading-actions {
    flex-direction: column;
  }

  .heading-actions button {
    width: 100%;
  }
}

/* FIN MODIFICADO POR BRAYAN */

</style>

