const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());


// Models user
const user = [];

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
























app.listen(3000, () => {
 console.log('http://localhost:3000');
});
