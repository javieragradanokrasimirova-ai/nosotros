import { AppState } from '../types';
import { addDays, getTodayISO } from './dateUtils';

export function createInitialState(): AppState {
  const today = getTodayISO();
  const tomorrow = addDays(today, 1);
  const in3Days = addDays(today, 3);
  const in14Days = addDays(today, 14);
  const nowISO = new Date().toISOString();

  // Pick Dec 24 of current year (or next year if already passed) for the user's doctor example
  const now = new Date();
  const dec24Year = now.getMonth() === 11 && now.getDate() > 24 ? now.getFullYear() + 1 : now.getFullYear();
  const dec24 = `${dec24Year}-12-24`;

  return {
    settings: {
      appName: 'Nosotros',
      tagline: 'Nuestro espacio compartido',
      pinCode: '',
      theme: 'light',
      notificationsEnabled: false,
      partners: {
        a: {
          id: 'a',
          name: 'Javi',
          initial: 'J',
          color: '#C85A32',
          softBg: '#FDF2EE',
        },
        b: {
          id: 'b',
          name: 'Ella',
          initial: 'E',
          color: '#3D7A5A',
          softBg: '#EEF6F1',
        },
      },
    },
    events: [
      {
        id: 'ev-pastilla',
        title: 'Tomar pastilla / vitaminas',
        date: today,
        time: '09:30',
        owner: 'b',
        category: 'salud',
        recurrence: 'daily',
        reminderMinutes: 0,
        notes: 'Recordatorio diario automático para que nunca se pase.',
        completedDates: [],
        createdBy: 'a',
        createdAt: nowISO,
        updatedAt: nowISO,
      },
      {
        id: 'ev-cena-hoy',
        title: 'Comprar ingredientes para la cena',
        date: today,
        time: '19:30',
        owner: 'both',
        category: 'hogar',
        recurrence: 'none',
        reminderMinutes: 30,
        notes: 'Pasar por el súper al salir.',
        completedDates: [],
        createdBy: 'a',
        createdAt: nowISO,
        updatedAt: nowISO,
      },
      {
        id: 'ev-mañana',
        title: 'Recoger paquete de correos',
        date: tomorrow,
        time: '17:00',
        owner: 'b',
        category: 'recordatorio',
        recurrence: 'none',
        reminderMinutes: 60,
        location: 'Oficina de correos del barrio',
        notes: 'Llevar el DNI.',
        completedDates: [],
        createdBy: 'b',
        createdAt: nowISO,
        updatedAt: nowISO,
      },
      {
        id: 'ev-plan-finde',
        title: 'Cena especial y cine',
        date: in3Days,
        time: '20:30',
        owner: 'both',
        category: 'plan',
        recurrence: 'none',
        reminderMinutes: 60,
        notes: 'Reservar mesa antes de las 18h.',
        completedDates: [],
        createdBy: 'a',
        createdAt: nowISO,
        updatedAt: nowISO,
      },
      {
        id: 'ev-medico-24',
        title: 'Cita con el médico',
        date: dec24,
        time: '10:30',
        owner: 'b',
        category: 'salud',
        recurrence: 'none',
        reminderMinutes: 1440,
        location: 'Centro de salud',
        notes: 'Llevar tarjeta sanitaria y resultados anteriores.',
        completedDates: [],
        createdBy: 'b',
        createdAt: nowISO,
        updatedAt: nowISO,
      },
    ],
    lists: [
      {
        id: 'list-compra',
        title: 'Lista de la compra',
        emoji: '🛒',
        updatedAt: nowISO,
        items: [
          { id: 'li-1', text: 'Leche de avena', done: false, addedBy: 'b', createdAt: nowISO },
          { id: 'li-2', text: 'Aguacates y tomates cherry', done: false, addedBy: 'a', createdAt: nowISO },
          { id: 'li-3', text: 'Café en grano', done: true, addedBy: 'a', createdAt: nowISO },
          { id: 'li-4', text: 'Pan integral', done: false, addedBy: 'b', createdAt: nowISO },
        ],
      },
      {
        id: 'list-pelis',
        title: 'Películas y series',
        emoji: '🎬',
        updatedAt: nowISO,
        items: [
          { id: 'li-5', text: 'Past Lives', done: false, addedBy: 'b', createdAt: nowISO },
          { id: 'li-6', text: 'Severance (T2)', done: false, addedBy: 'a', createdAt: nowISO },
        ],
      },
      {
        id: 'list-tareas',
        title: 'Pendientes de casa',
        emoji: '🏡',
        updatedAt: nowISO,
        items: [
          { id: 'li-7', text: 'Pedir cita ITV coche', done: false, addedBy: 'a', createdAt: nowISO },
          { id: 'li-8', text: 'Cambiar bombilla del salón', done: false, addedBy: 'b', createdAt: nowISO },
        ],
      },
    ],
    notes: [
      {
        id: 'note-1',
        title: 'No olvidar para el viaje',
        content: 'Cargadores, adaptador, dni, gafas de sol y reservar parking del aeropuerto.',
        tone: 'sand',
        pinned: true,
        author: 'b',
        updatedAt: nowISO,
      },
      {
        id: 'note-2',
        title: 'Clave del Wi-Fi y alarma',
        content: 'Aquí podemos dejar apuntados datos rápidos que siempre se nos olvidan cuando los necesitamos.',
        tone: 'paper',
        pinned: true,
        author: 'a',
        updatedAt: nowISO,
      },
    ],
    countdowns: [
      {
        id: 'cd-1',
        title: 'Escapada de fin de semana',
        targetDate: in14Days,
        emoji: '✈️',
        accent: 'both',
        note: 'Maletas listas el día de antes',
        createdBy: 'a',
        createdAt: nowISO,
      },
      {
        id: 'cd-2',
        title: 'Nochebuena',
        targetDate: dec24,
        emoji: '✨',
        accent: 'both',
        note: 'Cena en familia',
        createdBy: 'b',
        createdAt: nowISO,
      },
    ],
    activity: [
      {
        id: 'act-1',
        actor: 'b',
        action: 'añadió el evento',
        target: 'Cita con el médico (24 dic)',
        kind: 'event',
        createdAt: nowISO,
      },
      {
        id: 'act-2',
        actor: 'a',
        action: 'creó el recordatorio diario',
        target: 'Tomar pastilla / vitaminas',
        kind: 'event',
        createdAt: nowISO,
      },
    ],
  };
}
