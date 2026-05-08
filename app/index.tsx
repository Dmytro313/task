import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  FlatList, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';

// 1. Описуємо структуру нашого завдання
interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'Високий' | 'Середній' | 'Низький';
  isCompleted: boolean;
}

export default function App() {
  // --- СТАНИ ДОДАТКА ---
  const [tasks, setTasks] = useState<Task[]>([]);
  
  // Стани форми додавання
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Високий' | 'Середній' | 'Низький'>('Середній');

  // Стани для модального вікна редагування
  const [isModalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // --- 2. ЛОКАЛЬНЕ ЗБЕРЕЖЕННЯ (AsyncStorage) ---
  
  // Завантаження даних при старті додатка
  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const savedTasks = await AsyncStorage.getItem('@tasks_data');
      if (savedTasks) {
        setTasks(JSON.parse(savedTasks));
      }
    } catch (error) {
      Alert.alert('Помилка', 'Не вдалося завантажити завдання');
    }
  };

  // Функція для оновлення стану + паралельного збереження в пам'ять
  const updateAndSaveTasks = async (newTasks: Task[]) => {
    setTasks(newTasks);
    try {
      await AsyncStorage.setItem('@tasks_data', JSON.stringify(newTasks));
    } catch (error) {
      Alert.alert('Помилка', 'Не вдалося зберегти завдання');
    }
  };

  // --- 3. ВАЛІДАЦІЯ ТА ДОДАВАННЯ ---
  const handleAddTask = () => {
    // Валідація 1: Перевірка на порожнечу
    if (!title.trim() || !description.trim()) {
      Alert.alert('Увага!', 'Назва та опис не можуть бути порожніми.');
      return;
    }
    
    // Валідація 2: Додаткова перевірка (мінімальна довжина)
    if (title.trim().length < 3) {
      Alert.alert('Увага!', 'Назва завдання має містити щонайменше 3 символи.');
      return;
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title: title.trim(),
      description: description.trim(),
      priority: priority,
      isCompleted: false,
    };

    updateAndSaveTasks([newTask, ...tasks]);
    
    // Очищаємо форму після успішного додавання
    setTitle('');
    setDescription('');
    setPriority('Середній');
  };

  // --- 4. РЕДАГУВАННЯ, ВИДАЛЕННЯ ТА СТАТУС ---
  const toggleComplete = (id: string) => {
    const updatedTasks = tasks.map(task => 
      task.id === id ? { ...task, isCompleted: !task.isCompleted } : task
    );
    updateAndSaveTasks(updatedTasks);
  };

  const deleteTask = (id: string) => {
    Alert.alert('Підтвердження', 'Ви точно хочете видалити це завдання?', [
      { text: 'Скасувати', style: 'cancel' },
      { text: 'Видалити', style: 'destructive', onPress: () => {
          const updatedTasks = tasks.filter(task => task.id !== id);
          updateAndSaveTasks(updatedTasks);
        }
      }
    ]);
  };

  const clearAllTasks = () => {
    Alert.alert('Очистити все', 'Видалити всі завдання безповоротно?', [
      { text: 'Скасувати', style: 'cancel' },
      { text: 'Очистити', style: 'destructive', onPress: () => updateAndSaveTasks([]) }
    ]);
  };

  const saveEditedTask = () => {
    if (!editingTask) return;
    
    if (!editingTask.title.trim() || editingTask.title.trim().length < 3) {
      Alert.alert('Помилка', 'Назва має містити мінімум 3 символи.');
      return;
    }

    const updatedTasks = tasks.map(t => t.id === editingTask.id ? editingTask : t);
    updateAndSaveTasks(updatedTasks);
    setModalVisible(false);
  };

  // --- ВІДОБРАЖЕННЯ КАРТКИ ЗАВДАННЯ ---
  const renderItem = ({ item }: { item: Task }) => {
    const priorityColor = 
      item.priority === 'Високий' ? '#FF5252' : 
      item.priority === 'Середній' ? '#FFC107' : '#4CAF50';

    return (
      <View style={[styles.card, item.isCompleted && styles.cardCompleted]}>
        <TouchableOpacity style={styles.checkbox} onPress={() => toggleComplete(item.id)}>
          <MaterialIcons 
            name={item.isCompleted ? "check-box" : "check-box-outline-blank"} 
            size={28} 
            color={item.isCompleted ? "#4CAF50" : "#888"} 
          />
        </TouchableOpacity>
        
        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, item.isCompleted && styles.textStrike]}>{item.title}</Text>
          <Text style={[styles.cardDesc, item.isCompleted && styles.textStrike]}>{item.description}</Text>
          <Text style={[styles.priorityBadge, { backgroundColor: priorityColor }]}>
            {item.priority}
          </Text>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity onPress={() => { setEditingTask(item); setModalVisible(true); }}>
            <MaterialIcons name="edit" size={24} color="#2196F3" style={styles.actionIcon} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteTask(item.id)}>
            <MaterialIcons name="delete" size={24} color="#FF5252" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // --- ГОЛОВНИЙ РЕНДЕР ЕКРАНА ---
  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Мої Завдання</Text>
        {tasks.length > 0 && (
          <TouchableOpacity onPress={clearAllTasks}>
            <MaterialIcons name="delete-sweep" size={28} color="#FF5252" />
          </TouchableOpacity>
        )}
      </View>

      {/* ФОРМА ДОДАВАННЯ */}
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Назва завдання..."
          placeholderTextColor="#888"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={styles.input}
          placeholder="Опис завдання..."
          placeholderTextColor="#888"
          value={description}
          onChangeText={setDescription}
        />
        
        <View style={styles.prioritySelector}>
          {['Низький', 'Середній', 'Високий'].map((p) => (
            <TouchableOpacity 
              key={p} 
              style={[styles.priorityBtn, priority === p && styles.priorityBtnActive]}
              onPress={() => setPriority(p as any)}
            >
              <Text style={[styles.priorityBtnText, priority === p && styles.priorityBtnTextActive]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={handleAddTask}>
          <Text style={styles.addBtnText}>Додати завдання</Text>
        </TouchableOpacity>
      </View>

      {/* СПИСОК ЗАВДАНЬ */}
      <FlatList
        data={tasks}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Список порожній. Додайте своє перше завдання!</Text>
        }
      />

      {/* МОДАЛЬНЕ ВІКНО ДЛЯ РЕДАГУВАННЯ */}
      <Modal visible={isModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Редагувати завдання</Text>
            <TextInput
              style={styles.input}
              value={editingTask?.title}
              onChangeText={(text) => setEditingTask(prev => prev ? {...prev, title: text} : null)}
            />
            <TextInput
              style={styles.input}
              value={editingTask?.description}
              onChangeText={(text) => setEditingTask(prev => prev ? {...prev, description: text} : null)}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: '#888', flex: 1, marginRight: 10 }]} onPress={() => setModalVisible(false)}>
                <Text style={styles.addBtnText}>Скасувати</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.addBtn, { flex: 1 }]} onPress={saveEditedTask}>
                <Text style={styles.addBtnText}>Зберегти</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

// --- СТИЛІ ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#4CAF50' },
  form: { paddingHorizontal: 20, marginBottom: 20 },
  input: { backgroundColor: '#1E1E1E', color: '#FFF', padding: 15, borderRadius: 10, marginBottom: 12, fontSize: 16, borderWidth: 1, borderColor: '#333' },
  prioritySelector: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  priorityBtn: { flex: 1, padding: 10, alignItems: 'center', backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#333', marginHorizontal: 5, borderRadius: 8 },
  priorityBtnActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  priorityBtnText: { color: '#888', fontWeight: 'bold' },
  priorityBtnTextActive: { color: '#FFF' },
  addBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, alignItems: 'center' },
  addBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  listContainer: { paddingHorizontal: 20, paddingBottom: 30 },
  emptyText: { color: '#888', textAlign: 'center', marginTop: 50, fontSize: 16 },
  card: { flexDirection: 'row', backgroundColor: '#1E1E1E', padding: 15, borderRadius: 12, marginBottom: 15, alignItems: 'center' },
  cardCompleted: { opacity: 0.6 },
  checkbox: { marginRight: 15 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF', marginBottom: 5 },
  cardDesc: { fontSize: 14, color: '#AAA', marginBottom: 8 },
  textStrike: { textDecorationLine: 'line-through', color: '#666' },
  priorityBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, color: '#000', fontSize: 12, fontWeight: 'bold', overflow: 'hidden' },
  cardActions: { flexDirection: 'row', alignItems: 'center', marginLeft: 10 },
  actionIcon: { marginRight: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1E1E1E', padding: 20, borderRadius: 15 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFF', marginBottom: 15, textAlign: 'center' },
  modalActions: { flexDirection: 'row', marginTop: 10 }
});