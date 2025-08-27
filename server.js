const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;
const TODOS_FILE = path.join(__dirname, 'todos.json');

// Middleware
app.use(cors());
app.use(express.json());

// Función para leer todos del archivo
async function readTodos() {
  try {
    const data = await fs.readFile(TODOS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeTodos([]);
      return [];
    }
    throw error;
  }
}

// Función para escribir todos al archivo
async function writeTodos(todos) {
  await fs.writeFile(TODOS_FILE, JSON.stringify(todos, null, 2));
}

// GET /api/todos - Obtener todas las tareas
app.get('/api/todos', async (req, res) => {
  try {
    const todos = await readTodos();
    res.json(todos);
  } catch (error) {
    console.error('Error reading todos:', error);
    res.status(500).json({ error: 'Error al leer las tareas' });
  }
});

// POST /api/todos - Agregar nueva tarea
app.post('/api/todos', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'El texto es requerido' });
    }

    const todos = await readTodos();
    const newTodo = {
      id: Date.now().toString(), // ID simple usando timestamp
      text: text.trim(),
      completed: false,
      createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    await writeTodos(todos);
    
    res.status(201).json(newTodo);
  } catch (error) {
    console.error('Error adding todo:', error);
    res.status(500).json({ error: 'Error al agregar la tarea' });
  }
});

// PUT /api/todos/:id - Editar una tarea existente
app.put('/api/todos/:id', async (req, res) => {
  try {
    const todoId = req.params.id;
    const { text, completed } = req.body;
    
    const todos = await readTodos();
    const todoIndex = todos.findIndex(todo => todo.id === todoId);
    
    if (todoIndex === -1) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    
    // Actualizar la tarea
    if (text !== undefined) {
      todos[todoIndex].text = text.trim();
    }
    if (completed !== undefined) {
      todos[todoIndex].completed = completed;
    }
    todos[todoIndex].updatedAt = new Date().toISOString();
    
    await writeTodos(todos);
    res.json(todos[todoIndex]);
  } catch (error) {
    console.error('Error updating todo:', error);
    res.status(500).json({ error: 'Error al actualizar la tarea' });
  }
});

// DELETE /api/todos/:id - Eliminar una tarea
app.delete('/api/todos/:id', async (req, res) => {
  try {
    const todoId = req.params.id;
    const todos = await readTodos();
    
    const filteredTodos = todos.filter(todo => todo.id !== todoId);
    
    if (filteredTodos.length === todos.length) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    
    await writeTodos(filteredTodos);
    res.json({ message: 'Tarea eliminada exitosamente', id: todoId });
  } catch (error) {
    console.error('Error deleting todo:', error);
    res.status(500).json({ error: 'Error al eliminar tarea' });
  }
});

// Inicializar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});