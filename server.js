const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = 'brasfretes_secret_2026';

// Banco em memória (substituir por MongoDB/PostgreSQL depois)
let users = [];
let fretes = [
  { id: '1', nome: 'TransLog Express', prazo: '2-3 dias', precoBase: 150, rating: 4.8, whatsapp: '5511999990001' },
  { id: '2', nome: 'Rápido Fretes', prazo: '1-2 dias', precoBase: 180, rating: 4.6, whatsapp: '5511999990002' },
  { id: '3', nome: 'Nacional Cargas', prazo: '3-4 dias', precoBase: 130, rating: 4.4, whatsapp: '5511999990003' },
  { id: '4', nome: 'Expresso Brasil', prazo: '2-4 dias', precoBase: 160, rating: 4.7, whatsapp: '5511999990004' },
];
let pedidos = [];

app.get('/', (req, res) => res.json({ message: 'API Brás Fretes v2 online' }));

// Auth
app.post('/api/register', async (req, res) => {
  const { nome, email, senha, tipo, telefone } = req.body;
  if (users.find(u => u.email === email)) return res.status(400).json({ error: 'E-mail já cadastrado' });
  const hash = await bcrypt.hash(senha, 10);
  const user = { id: uuidv4(), nome, email, senha: hash, tipo: tipo || 'cliente', telefone };
  users.push(user);
  const token = jwt.sign({ id: user.id, tipo: user.tipo }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, nome, email, tipo: user.tipo } });
});

app.post('/api/login', async (req, res) => {
  const { email, senha } = req.body;
  const user = users.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(senha, user.senha))) return res.status(401).json({ error: 'Credenciais inválidas' });
  const token = jwt.sign({ id: user.id, tipo: user.tipo }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, nome: user.nome, email, tipo: user.tipo } });
});

// Cotação
app.post('/api/cotacao', (req, res) => {
  const { origem, destino, peso = 10 } = req.body;
  const resultados = fretes.map(f => ({
    ...f,
    precoFinal: (f.precoBase + peso * 0.85).toFixed(2),
    origem,
    destino
  }));
  res.json(resultados);
});

// Pedidos
app.post('/api/pedidos', (req, res) => {
  const pedido = {
    id: 'BF-' + Math.floor(1000 + Math.random() * 9000),
    ...req.body,
    status: 'Aguardando pagamento',
    criadoEm: new Date().toISOString(),
    pix: {
      qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=00020126580014br.gov.bcb.pix0136brasfretes' + Date.now(),
      copiaCola: '00020126580014br.gov.bcb.pix0136brasfretes' + Date.now()
    }
  };
  pedidos.push(pedido);
  res.json(pedido);
});

app.get('/api/pedidos', (req, res) => res.json(pedidos));

// WhatsApp (gera link)
app.post('/api/whatsapp', (req, res) => {
  const { telefone, mensagem } = req.body;
  const link = `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`;
  res.json({ link });
});

// Área da transportadora
app.get('/api/transportadora/pedidos', (req, res) => {
  res.json(pedidos.filter(p => p.status !== 'Cancelado'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Brás Fretes API v2 rodando na porta ${PORT}`));