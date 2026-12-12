const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());
app.use((req, res, next) => { req.body ??= {}; next(); });

const creneaux = [
    { id: crypto.randomUUID(), date: '2026-12-14', start: '09:00', end: '10:00' },
    { id: crypto.randomUUID(), date: '2026-12-14', start: '10:00', end: '11:00' },
    { id: crypto.randomUUID(), date: '2026-12-14', start: '11:00', end: '12:00' }
];

const reservations = [
    { id: crypto.randomUUID(), userId: '5b0c1f0e-7c1e-4d52-9a55-3a1f0f6a1d01', creneauId: creneaux[0].id }
];

function estReserve(creneauId) {
    return reservations.some(r => r.creneauId === creneauId);
}

// Models user
const users = [
    { id: '5b0c1f0e-7c1e-4d52-9a55-3a1f0f6a1d01', email: 'demo@test.fr', password: 'demo123' }
];

function trouverUtilisateurParEmail(email) { 
    return users.find(u => u.email === email); 
}

function trouverUtilisateurParId(id) { 
    return users.find(u => u.id === id); 
}

function creerUtilisateur(email, password) {
    const user = { id: randomUUID(), email, password };
    users.push(user);
    return user;
}

// Moduls session 

const sessions = { 'token-demo': '5b0c1f0e-7c1e-4d52-9a55-3a1f0f6a1d01' };
const { randomUUID } = crypto;

function creerSession(userId) {
    const token = randomUUID();
    sessions[token] = userId;
    return token;
}

function trouverSession(token){
    return sessions[token];
}

//  controlleur user 

function inscrire(req, res) {
    const{ email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({message: 'email et password obligatoires' });
    }

    const emailNet = email.trim().toLowerCase();
    if (!emailNet.includes('@') || password.length < 6) {
        return res.status(400).json({ message: 'email invalide ou mot de passe trop court' });
    }

    if (trouverUtilisateurParEmail(emailNet)) {
        return res.status(409).json({ message: 'email déjà utilisé' });
    }

    const user = creerUtilisateur(emailNet, password);
    return res.status(201).json({id: user.id, email: user.email });
}

//  Controllers session 

function connecter(req, res) {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({message: 'email et password obligatoires' });
    }

    const user = trouverUtilisateurParEmail(email.trim().toLowerCase());
    if (!user || user.password !== password){
        return res.status(401).json({ message: 'identifiants invalides' });
    }

    const token = creerSession(user.id);
    return res.status(200).json({ token });
}

// Middlewares

function authentifier(req, res, next) {
    const token = (req.headers.authorization || '').split(' ')[1];
    const user = trouverUtilisateurParId(trouverSession(token));

    if (!user) {
        return res.status(401).json({ message: 'authentification requise' });
    }

    req.userId = user.id;
    req.token = token;
    next();
}

function trouverUtilisateur(req, res, next) {
    req.user = trouverUtilisateurParId(req.params.id);

    if (!req.user) {
        return res.status(404).json({ message: 'utilisateur introuvable' });
    }
    next();
}

function seulementMonCompte(req, res, next) {
    if (req.user.id !== req.userId) {
        return res.status(403).json({ message: 'accès interdit' });
    }
    next();
}

function trouverCreneau(req, res, next) {
    req.creneau = creneaux.find(c => c.id === req.params.id);

    if (!req.creneau) {
        return res.status(404).json({ message: 'créneau introuvable' });
    }
    next();
}

function trouverMaReservation(req, res, next) {
    req.reservation = reservations.find(r => r.id === req.params.id);

    if (!req.reservation) {
        return res.status(404).json({ message: 'réservation introuvable' });
    }
    if (req.reservation.userId !== req.userId) {
        return res.status(403).json({ message: 'accès interdit' });
    }
    next();
}

//  Controllers users

function sansMotDePasse({ id, email }) {
    return { id, email };
}

function listerUtilisateurs(req, res) {
    return res.status(200).json(users.map(sansMotDePasse));
}

function lireUtilisateur(req, res) {
    return res.status(200).json(sansMotDePasse(req.user));
}

function modifierUtilisateur(req, res) {
    const { email, password } = req.body;

    if (email === undefined && password === undefined) {
        return res.status(400).json({ message: 'email ou password obligatoire' });
    }
    if (email !== undefined && (typeof email !== 'string' || !email.includes('@'))) {
        return res.status(400).json({ message: 'email invalide' });
    }
    if (password !== undefined && (typeof password !== 'string' || password.length < 6)) {
        return res.status(400).json({ message: 'mot de passe trop court' });
    }

    const emailNet = email?.trim().toLowerCase();
    const other = emailNet && trouverUtilisateurParEmail(emailNet);

    if (other && other.id !== req.user.id) {
        return res.status(409).json({ message: 'email déjà utilisé' });
    }

    req.user.email = emailNet ?? req.user.email;
    req.user.password = password ?? req.user.password;
    return res.status(200).json(sansMotDePasse(req.user));
}

function supprimerUtilisateur(req, res) {
    users.splice(users.indexOf(req.user), 1);

    for (let i = reservations.length - 1; i >= 0; i--) {
        if (reservations[i].userId === req.userId) reservations.splice(i, 1);
    }
    for (const token in sessions) {
        if (sessions[token] === req.userId) delete sessions[token];
    }
    return res.status(204).end();
}

//  Controllers sessions

function lireSession(req, res) {
    return res.status(200).json(sansMotDePasse(trouverUtilisateurParId(req.userId)));
}

function supprimerSession(req, res) {
    delete sessions[req.token];
    return res.status(204).end();
}

//  Controllers créneaux

function avecDisponibilite(creneau) {
    return { ...creneau, available: !estReserve(creneau.id) };
}

function horaireValide(date, start, end) {
    const hour = /^([01]\d|2[0-3]):[0-5]\d$/;
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(new Date(date))
        && hour.test(start) && hour.test(end) && start < end;
}

function listerCreneaux(req, res) {
    return res.status(200).json(creneaux.map(avecDisponibilite));
}

function lireCreneau(req, res) {
    return res.status(200).json(avecDisponibilite(req.creneau));
}

function creerCreneau(req, res) {
    const { date, start, end } = req.body;

    if (!horaireValide(date, start, end)) {
        return res.status(400).json({ message: 'date (AAAA-MM-JJ), start et end (HH:MM) invalides' });
    }

    const creneau = { id: randomUUID(), date, start, end };
    creneaux.push(creneau);
    return res.status(201).json(avecDisponibilite(creneau));
}

function modifierCreneau(req, res) {
    const { date = req.creneau.date, start = req.creneau.start, end = req.creneau.end } = req.body;

    if (req.body.date === undefined && req.body.start === undefined && req.body.end === undefined) {
        return res.status(400).json({ message: 'date, start ou end obligatoire' });
    }
    if (!horaireValide(date, start, end)) {
        return res.status(400).json({ message: 'date (AAAA-MM-JJ), start et end (HH:MM) invalides' });
    }
    if (estReserve(req.creneau.id)) {
        return res.status(409).json({ message: 'créneau réservé' });
    }

    Object.assign(req.creneau, { date, start, end });
    return res.status(200).json(avecDisponibilite(req.creneau));
}

function supprimerCreneau(req, res) {
    if (estReserve(req.creneau.id)) {
        return res.status(409).json({ message: 'créneau réservé' });
    }

    creneaux.splice(creneaux.indexOf(req.creneau), 1);
    return res.status(204).end();
}

//  Controllers réservations

function validerCreneau(req, res, next) {
    const { creneauId } = req.body;

    if (typeof creneauId !== 'string') {
        return res.status(400).json({ message: 'creneauId doit être une chaîne' });
    }
    if (!creneaux.some(c => c.id === creneauId)) {
        return res.status(404).json({ message: 'créneau introuvable' });
    }
    if (estReserve(creneauId) && req.reservation?.creneauId !== creneauId) {
        return res.status(409).json({ message: 'créneau déjà réservé' });
    }
    next();
}

function listerReservations(req, res) {
    return res.status(200).json(reservations.filter(r => r.userId === req.userId));
}

function lireReservation(req, res) {
    return res.status(200).json(req.reservation);
}

function creerReservation(req, res) {
    const reservation = { id: randomUUID(), userId: req.userId, creneauId: req.body.creneauId };
    reservations.push(reservation);
    return res.status(201).json(reservation);
}

function modifierReservation(req, res) {
    req.reservation.creneauId = req.body.creneauId;
    return res.status(200).json(req.reservation);
}

function supprimerReservation(req, res) {
    reservations.splice(reservations.indexOf(req.reservation), 1);
    return res.status(204).end();
}

// Routes
app.post('/users', inscrire);
app.get('/users', authentifier, listerUtilisateurs);
app.get('/users/:id', authentifier, trouverUtilisateur, lireUtilisateur);
app.patch('/users/:id', authentifier, trouverUtilisateur, seulementMonCompte, modifierUtilisateur);
app.delete('/users/:id', authentifier, trouverUtilisateur, seulementMonCompte, supprimerUtilisateur);

app.post('/sessions', connecter);
app.get('/sessions/current', authentifier, lireSession);
app.delete('/sessions/current', authentifier, supprimerSession);

app.get('/creneaux', authentifier, listerCreneaux);
app.get('/creneaux/:id', authentifier, trouverCreneau, lireCreneau);
app.post('/creneaux', authentifier, creerCreneau);
app.patch('/creneaux/:id', authentifier, trouverCreneau, modifierCreneau);
app.delete('/creneaux/:id', authentifier, trouverCreneau, supprimerCreneau);

app.get('/reservations', authentifier, listerReservations);
app.get('/reservations/:id', authentifier, trouverMaReservation, lireReservation);
app.post('/reservations', authentifier, validerCreneau, creerReservation);
app.patch('/reservations/:id', authentifier, trouverMaReservation, validerCreneau, modifierReservation);
app.delete('/reservations/:id', authentifier, trouverMaReservation, supprimerReservation);

app.use((err, req, res, next) => res.status(err.status || 500).json({ message: 'requête invalide' }));

app.listen(3000, () => {
console.log('http://localhost:3000');
});

