const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());
app.use((req, res, next) => { req.body ??= {}; next(); });

const creneaux = [
    { id: 1, start: '09:00', end: '10:00', userId: null },
    { id: 2, start: '10:00', end: '11:00', userId: null },
    { id: 3, start: '11:00', end: '12:00', userId: null }
];

// Models user
const users = [];

function findUserByEmail(email) { 
    return users.find(u => u.email === email); 
}

function findUserById(id) { 
    return users.find(u => u.id === id); 
}

function createUser(email, password) {
    const user = { id: randomUUID(), email, password };
    users.push(user);
    return user;
}

// Moduls session 

const sessions = {}; // token -> id de l'utilisateur
const { randomUUID } = crypto;

function createSession(userId) {
    const token = randomUUID();
    sessions[token] = userId;
    return token;
}

function findSession(token){
    return sessions[token];
}

//  controlleur user 

function register(req, res) {
    const{ email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({message: 'email et password obligatoires' });
    }

    const emailNet = email.trim().toLowerCase();
    if (!emailNet.includes('@') || password.length < 6) {
        return res.status(400).json({ message: 'email invalide ou mot de passe trop court' });
    }

    if (findUserByEmail(emailNet)) {
        return res.status(409).json({ message: 'email déjà utilisé' });
    }

    const user = createUser(emailNet, password);
    return res.status(201).json({id: user.id, email: user.email });
}

//  Controllers session 

function login(req, res) {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({message: 'email et password obligatoires' });
    }

    const user = findUserByEmail(email.trim().toLowerCase());
    if (!user || user.password !== password){
        return res.status(401).json({ message: 'identifiants invalides' });
    }

    const token = createSession(user.id);
    return res.status(200).json({ token });
}

// En-tête attendu : Authorization: Bearer <token>
function auth(req, res, next) {
    const token = (req.headers.authorization || '').split(' ')[1];
    const user = findUserById(findSession(token));

    if (!user) {
        return res.status(401).json({ message: 'authentification requise' });
    }

    req.userId = user.id;
    next();
}

function listCreneaux(req, res) {
    const list = creneaux.map(({ id, start, end, userId }) => ({ id, start, end, available: !userId }));
    return res.status(200).json(list);
}

function createReservation(req, res) {
    const { creneauId } = req.body;

    if (!Number.isInteger(creneauId)) {
        return res.status(400).json({ message: 'creneauId doit être un entier' });
    }

    const creneau = creneaux.find(c => c.id === creneauId);

    if (!creneau) {
        return res.status(404).json({ message: 'créneau introuvable' });
    }

    if (creneau.userId) {
        return res.status(409).json({ message: 'créneau déjà réservé' });
    }

    creneau.userId = req.userId;
    return res.status(201).json({ creneauId });
}

app.use((err, req, res, next) => res.status(err.status || 500).json({ message: 'requête invalide' }));

app.post('/users', register);
app.post('/sessions', login);
app.get('/creneaux', auth, listCreneaux);
app.post('/reservations', auth, createReservation);

app.listen(3000, () => {
 console.log('http://localhost:3000');
});
