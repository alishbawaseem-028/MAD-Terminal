
// App.js - Smart Student Companion App (Fixed Hook Order)
// Uses Firebase Authentication + Realtime Database (compat SDK 8.10.0)

import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import firebase from 'firebase';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

// ----- Firebase Configuration (with Realtime Database) -----
const firebaseConfig = {
  apiKey: "AIzaSyChoDuq8umxleKHvVuh9p-GkENAifk_JiU",
  authDomain: "smartstudentcompanionapp.firebaseapp.com",
  databaseURL: "https://smartstudentcompanionapp-default-rtdb.firebaseio.com",
  projectId: "smartstudentcompanionapp",
  storageBucket: "smartstudentcompanionapp.firebasestorage.app",
  messagingSenderId: "180496437524",
  appId: "1:180496437524:web:eee997c2c2d8d408783201",
  measurementId: "G-WZP63MLCTX"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const database = firebase.database();

// Theme Context
const ThemeContext = createContext();

// Helper: format timestamp from Realtime DB
const formatTimestamp = (timestamp) => {
  if (!timestamp) return 'Just now';
  const date = new Date(timestamp);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// ---------- Reusable Components ----------
const Card = ({ children, style, onPress }) => {
  const { theme } = useContext(ThemeContext);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      style={[
        styles.card,
        {
          backgroundColor: theme === 'dark' ? '#1e1e2f' : '#ffffff',
          borderColor: theme === 'dark' ? '#2c2c3a' : '#e0e0e0',
        },
        style,
      ]}
    >
      {children}
    </TouchableOpacity>
  );
};

const CustomButton = ({ title, onPress, variant = 'primary', loading = false, style }) => {
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';
  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === 'primary' ? styles.primaryButton : styles.secondaryButton,
        { backgroundColor: variant === 'primary' ? '#6c5ce7' : isDark ? '#2c2c3a' : '#f0f0f0' },
        style,
      ]}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <Text style={[styles.buttonText, variant === 'secondary' && { color: isDark ? '#ffffff' : '#333' }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const SplashScreen = () => (
  <View style={styles.splashContainer}>
    <FontAwesome5 name="graduation-cap" size={80} color="#ffffff" />
    <Text style={styles.splashTitle}>Smart Student Companion</Text>
    <ActivityIndicator size="large" color="#ffffff" style={{ marginTop: 20 }} />
  </View>
);

// ---------- Authentication Screens (Q1) ----------
const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    setLoading(true);
    try {
      await auth.signInWithEmailAndPassword(email, password);
    } catch (error) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <ScrollView contentContainerStyle={styles.authScroll}>
        <View style={styles.authHeader}>
          <FontAwesome5 name="user-graduate" size={60} color="#6c5ce7" />
          <Text style={[styles.authTitle, { color: isDark ? '#fff' : '#333' }]}>Welcome Back</Text>
          <Text style={[styles.authSubtitle, { color: isDark ? '#aaa' : '#666' }]}>Login to continue</Text>
        </View>
        <View style={styles.authForm}>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="Email"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="Password"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <CustomButton title="Login" onPress={handleLogin} loading={loading} />
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={[styles.authLink, { color: '#6c5ce7' }]}>Don't have an account? Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const SignupScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await auth.createUserWithEmailAndPassword(email, password);
    } catch (error) {
      Alert.alert('Signup Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <ScrollView contentContainerStyle={styles.authScroll}>
        <View style={styles.authHeader}>
          <FontAwesome5 name="user-plus" size={60} color="#6c5ce7" />
          <Text style={[styles.authTitle, { color: isDark ? '#fff' : '#333' }]}>Create Account</Text>
          <Text style={[styles.authSubtitle, { color: isDark ? '#aaa' : '#666' }]}>Join us today</Text>
        </View>
        <View style={styles.authForm}>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="Email"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="Password"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="Confirm Password"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />
          <CustomButton title="Sign Up" onPress={handleSignup} loading={loading} />
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={[styles.authLink, { color: '#6c5ce7' }]}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// Home Screen (Q1: display user email + logout)
const HomeScreen = () => {
  const user = auth.currentUser;
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await auth.signOut();
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <ScrollView contentContainerStyle={styles.homeScroll}>
        <View style={styles.homeHeader}>
          <View style={styles.profileCircle}>
            <FontAwesome5 name="user-alt" size={30} color="#6c5ce7" />
          </View>
          <Text style={[styles.welcomeText, { color: isDark ? '#fff' : '#333' }]}>Welcome,</Text>
          <Text style={[styles.userEmail, { color: isDark ? '#aaa' : '#666' }]}>{user?.email}</Text>
        </View>
        <Card style={styles.infoCard}>
          <Ionicons name="school-outline" size={32} color="#6c5ce7" />
          <Text style={[styles.infoTitle, { color: isDark ? '#fff' : '#333' }]}>Smart Student Companion</Text>
          <Text style={[styles.infoText, { color: isDark ? '#aaa' : '#666' }]}>
            Your all-in-one study assistant. Manage notes, explore weather and shows, customize your experience.
          </Text>
        </Card>
        <CustomButton title="Logout" onPress={handleLogout} variant="secondary" />
      </ScrollView>
    </SafeAreaView>
  );
};

// ---------- Notes Screen (Q2: Realtime Database CRUD) ----------
const NotesScreen = () => {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    const userId = user.uid;
    const notesRef = database.ref(`notes/${userId}`);
    const onValueChange = notesRef.on('value', (snapshot) => {
      const data = snapshot.val();
      const notesList = [];
      if (data) {
        Object.keys(data).forEach((key) => {
          notesList.push({ id: key, ...data[key] });
        });
        notesList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      }
      setNotes(notesList);
      setLoading(false);
    }, (error) => {
      Alert.alert('Error', 'Failed to load notes');
      setLoading(false);
    });
    return () => notesRef.off('value', onValueChange);
  }, [user]);

  const addNote = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Error', 'Please enter title and description');
      return;
    }
    try {
      const userId = user.uid;
      const notesRef = database.ref(`notes/${userId}`);
      const newNoteRef = notesRef.push();
      await newNoteRef.set({
        title: title.trim(),
        description: description.trim(),
        timestamp: Date.now(),
      });
      setTitle('');
      setDescription('');
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to add note');
    }
  };

  const deleteNote = async (id) => {
    Alert.alert(
      'Delete',
      'Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const userId = user.uid;
              await database.ref(`notes/${userId}/${id}`).remove();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete note');
            }
          },
        },
      ]
    );
  };

  const renderNote = ({ item }) => (
    <Card style={styles.noteCard}>
      <View style={styles.noteHeader}>
        <Text style={[styles.noteTitle, { color: isDark ? '#fff' : '#333' }]}>{item.title}</Text>
        <TouchableOpacity onPress={() => deleteNote(item.id)}>
          <Ionicons name="trash-outline" size={22} color="#ff6b6b" />
        </TouchableOpacity>
      </View>
      <Text style={[styles.noteDesc, { color: isDark ? '#aaa' : '#666' }]}>{item.description}</Text>
      <Text style={[styles.noteTime, { color: isDark ? '#777' : '#999' }]}>{formatTimestamp(item.timestamp)}</Text>
    </Card>
  );

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
        <ActivityIndicator size="large" color="#6c5ce7" />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <View style={styles.notesHeader}>
        <Text style={[styles.screenTitle, { color: isDark ? '#fff' : '#333' }]}>My Notes</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Ionicons name="add-circle" size={44} color="#6c5ce7" />
        </TouchableOpacity>
      </View>
      <FlatList
        data={notes}
        renderItem={renderNote}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.notesList}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: isDark ? '#aaa' : '#666' }]}>No notes yet. Add one!</Text>
        }
      />
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? '#1e1e2f' : '#fff' }]}>
            <Text style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>Add New Note</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: isDark ? '#2c2c3a' : '#f0f0f0', color: isDark ? '#fff' : '#333' }]}
              placeholder="Title"
              placeholderTextColor={isDark ? '#aaa' : '#999'}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.modalInput, styles.modalTextArea, { backgroundColor: isDark ? '#2c2c3a' : '#f0f0f0', color: isDark ? '#fff' : '#333' }]}
              placeholder="Description"
              placeholderTextColor={isDark ? '#aaa' : '#999'}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
            />
            <View style={styles.modalButtons}>
              <CustomButton title="Cancel" onPress={() => setModalVisible(false)} variant="secondary" style={styles.modalButton} />
              <CustomButton title="Save" onPress={addNote} style={styles.modalButton} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// ---------- Settings Screen (Q3: AsyncStorage) ----------
const SettingsScreen = () => {
  const [username, setUsername] = useState('');
  const [favoriteSubject, setFavoriteSubject] = useState('');
  const [themePref, setThemePref] = useState('light');
  const [message, setMessage] = useState('');
  const { theme, toggleTheme } = useContext(ThemeContext);
  const isDark = theme === 'dark';

  useEffect(() => {
    loadData();
  }, []);

  const saveData = async () => {
    try {
      await AsyncStorage.setItem('@username', username);
      await AsyncStorage.setItem('@favoriteSubject', favoriteSubject);
      await AsyncStorage.setItem('@theme', themePref);
      if (themePref !== theme) {
        toggleTheme();
      }
      setMessage('Settings saved successfully!');
      setTimeout(() => setMessage(''), 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const loadData = async () => {
    try {
      const savedUsername = await AsyncStorage.getItem('@username');
      const savedSubject = await AsyncStorage.getItem('@favoriteSubject');
      const savedTheme = await AsyncStorage.getItem('@theme');
      if (savedUsername) setUsername(savedUsername);
      if (savedSubject) setFavoriteSubject(savedSubject);
      if (savedTheme) setThemePref(savedTheme);
    } catch (error) {
      Alert.alert('Error', 'Failed to load settings');
    }
  };

  const clearData = async () => {
    try {
      await AsyncStorage.multiRemove(['@username', '@favoriteSubject', '@theme']);
      setUsername('');
      setFavoriteSubject('');
      setThemePref('light');
      if (theme !== 'light') toggleTheme();
      setMessage('Settings cleared!');
      setTimeout(() => setMessage(''), 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to clear settings');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <ScrollView contentContainerStyle={styles.settingsScroll}>
        <Text style={[styles.screenTitle, { color: isDark ? '#fff' : '#333' }]}>Settings</Text>
        <Card style={styles.settingsCard}>
          <Text style={[styles.label, { color: isDark ? '#fff' : '#333' }]}>Username</Text>
          <TextInput
            style={[styles.settingInput, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="Enter username"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={username}
            onChangeText={setUsername}
          />
          <Text style={[styles.label, { color: isDark ? '#fff' : '#333' }]}>Favorite Subject</Text>
          <TextInput
            style={[styles.settingInput, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
            placeholder="e.g., Mathematics, Physics"
            placeholderTextColor={isDark ? '#aaa' : '#999'}
            value={favoriteSubject}
            onChangeText={setFavoriteSubject}
          />
          <Text style={[styles.label, { color: isDark ? '#fff' : '#333' }]}>Theme Preference</Text>
          <View style={styles.themeOptions}>
            <TouchableOpacity
              style={[styles.themeOption, themePref === 'light' && styles.themeOptionSelected]}
              onPress={() => setThemePref('light')}
            >
              <Text style={[styles.themeOptionText, { color: isDark ? '#fff' : '#333' }]}>Light</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.themeOption, themePref === 'dark' && styles.themeOptionSelected]}
              onPress={() => setThemePref('dark')}
            >
              <Text style={[styles.themeOptionText, { color: isDark ? '#fff' : '#333' }]}>Dark</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.settingsButtons}>
            <CustomButton title="Save Data" onPress={saveData} style={styles.settingsBtn} />
            <CustomButton title="Load Data" onPress={loadData} variant="secondary" style={styles.settingsBtn} />
            <CustomButton title="Clear Data" onPress={clearData} variant="secondary" style={styles.settingsBtn} />
          </View>
          {message ? <Text style={styles.messageText}>{message}</Text> : null}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

// ---------- Explore Screen (Q4: Weather API + TV Maze API) ----------
const ExploreScreen = ({ navigation }) => {
  const [weather, setWeather] = useState(null);
  const [shows, setShows] = useState([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [showsLoading, setShowsLoading] = useState(false);
  const [city, setCity] = useState('London');
  const [weatherError, setWeatherError] = useState('');
  const [showsError, setShowsError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';

  const fetchWeather = async (cityName) => {
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=47086217170c05040f7e41f0e52293d2`);
      const data = await response.json();
      if (data.temperature) {
        setWeather({
          city: cityName,
          temperature: data.temperature,
          condition: data.description || 'Clear',
        });
      } else {
        setWeatherError('City not found');
        setWeather(null);
      }
    } catch (error) {
      setWeatherError('Failed to fetch weather');
      setWeather(null);
    } finally {
      setWeatherLoading(false);
    }
  };

  const fetchShows = async () => {
    setShowsLoading(true);
    setShowsError('');
    try {
      const response = await fetch('https://api.tvmaze.com/shows?page=1');
      const data = await response.json();
      setShows(data.slice(0, 15));
    } catch (error) {
      setShowsError('Failed to fetch shows');
    } finally {
      setShowsLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather('London');
    fetchShows();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Promise.all([fetchWeather(city), fetchShows()]).finally(() => setRefreshing(false));
  }, [city]);

  const getWeatherIcon = (condition) => {
    if (condition?.toLowerCase().includes('rain')) return '🌧️';
    if (condition?.toLowerCase().includes('cloud')) return '☁️';
    if (condition?.toLowerCase().includes('sun')) return '☀️';
    if (condition?.toLowerCase().includes('snow')) return '❄️';
    return '🌈';
  };

  const renderShowItem = ({ item }) => (
    <Card onPress={() => navigation.navigate('Details', { show: item })} style={styles.showCard}>
      <Image source={{ uri: item.image?.medium || 'https://via.placeholder.com/210x295' }} style={styles.showImage} />
      <View style={styles.showInfo}>
        <Text style={[styles.showTitle, { color: isDark ? '#fff' : '#333' }]} numberOfLines={1}>{item.name}</Text>
        <Text style={[styles.showRating, { color: isDark ? '#aaa' : '#666' }]}>⭐ {item.rating?.average || 'N/A'}</Text>
        <Text style={[styles.showDesc, { color: isDark ? '#aaa' : '#666' }]} numberOfLines={2}>
          {item.summary?.replace(/<[^>]*>/g, '').slice(0, 100)}...
        </Text>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <ScrollView
        contentContainerStyle={styles.exploreScroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6c5ce7']} />}
      >
        <Text style={[styles.screenTitle, { color: isDark ? '#fff' : '#333' }]}>Weather</Text>
        <Card style={styles.weatherCard}>
          <View style={styles.weatherSearch}>
            <TextInput
              style={[styles.cityInput, { backgroundColor: isDark ? '#1e1e2f' : '#fff', color: isDark ? '#fff' : '#333', borderColor: isDark ? '#2c2c3a' : '#e0e0e0' }]}
              placeholder="Enter city"
              placeholderTextColor={isDark ? '#aaa' : '#999'}
              value={city}
              onChangeText={setCity}
            />
            <CustomButton title="Search" onPress={() => fetchWeather(city)} style={styles.weatherBtn} />
          </View>
          {weatherLoading ? (
            <ActivityIndicator size="large" color="#6c5ce7" />
          ) : weatherError ? (
            <Text style={[styles.errorText, { color: '#ff6b6b' }]}>{weatherError}</Text>
          ) : weather ? (
            <View style={styles.weatherInfo}>
              <Text style={[styles.weatherCity, { color: isDark ? '#fff' : '#333' }]}>{weather.city}</Text>
              <Text style={[styles.weatherTemp, { color: isDark ? '#fff' : '#333' }]}>{weather.temperature}</Text>
              <Text style={[styles.weatherCondition, { color: isDark ? '#aaa' : '#666' }]}>
                {getWeatherIcon(weather.condition)} {weather.condition}
              </Text>
            </View>
          ) : null}
        </Card>

        <Text style={[styles.screenTitle, { color: isDark ? '#fff' : '#333' }]}>Popular TV Shows</Text>
        {showsLoading ? (
          <ActivityIndicator size="large" color="#6c5ce7" style={styles.loader} />
        ) : showsError ? (
          <Text style={[styles.errorText, { color: '#ff6b6b' }]}>{showsError}</Text>
        ) : (
          <FlatList
            data={shows}
            renderItem={renderShowItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            contentContainerStyle={styles.showsList}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// Details Screen (Q4: on-click details)
const DetailsScreen = ({ route }) => {
  const { show } = route.params;
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <ScrollView contentContainerStyle={styles.detailsScroll}>
        <Image source={{ uri: show.image?.original || show.image?.medium || 'https://via.placeholder.com/400x600' }} style={styles.detailImage} />
        <View style={styles.detailContent}>
          <Text style={[styles.detailTitle, { color: isDark ? '#fff' : '#333' }]}>{show.name}</Text>
          <Text style={[styles.detailRating, { color: isDark ? '#aaa' : '#666' }]}>⭐ Rating: {show.rating?.average || 'N/A'}</Text>
          <Text style={[styles.detailGenre, { color: isDark ? '#aaa' : '#666' }]}>Genres: {show.genres?.join(', ') || 'N/A'}</Text>
          <Text style={[styles.detailStatus, { color: isDark ? '#aaa' : '#666' }]}>Status: {show.status || 'N/A'}</Text>
          <Text style={[styles.detailSummaryTitle, { color: isDark ? '#fff' : '#333' }]}>Summary</Text>
          <Text style={[styles.detailSummary, { color: isDark ? '#aaa' : '#666' }]}>
            {show.summary?.replace(/<[^>]*>/g, '') || 'No summary available.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ---------- Navigation (Q5: Bottom Tabs, Stack) ----------
const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const MainTabs = () => {
  const { theme } = useContext(ThemeContext);
  const isDark = theme === 'dark';
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Notes') iconName = focused ? 'document-text' : 'document-text-outline';
          else if (route.name === 'Explore') iconName = focused ? 'compass' : 'compass-outline';
          else iconName = focused ? 'settings' : 'settings-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6c5ce7',
        tabBarInactiveTintColor: isDark ? '#aaa' : '#999',
        tabBarStyle: { backgroundColor: isDark ? '#1e1e2f' : '#fff', borderTopColor: isDark ? '#2c2c3a' : '#e0e0e0' },
        headerStyle: { backgroundColor: isDark ? '#1e1e2f' : '#fff', elevation: 0 },
        headerTitleStyle: { color: isDark ? '#fff' : '#333' },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Notes" component={NotesScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};

const AppStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MainTabs" component={MainTabs} />
    <Stack.Screen name="Details" component={DetailsScreen} options={{ headerShown: true, title: 'Show Details' }} />
  </Stack.Navigator>
);

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
  </Stack.Navigator>
);

// ---------- Theme Provider (Bonus Dark Mode) ----------
const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('@theme');
        if (savedTheme) setTheme(savedTheme);
      } catch (error) {
        console.log('Error loading theme');
      } finally {
        setIsLoading(false);
      }
    };
    loadTheme();
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    AsyncStorage.setItem('@theme', newTheme);
  };

  if (isLoading) return <SplashScreen />;
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
};

// ---------- App Content (Handles Auth & StatusBar) ----------
const AppContent = () => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const { theme } = useContext(ThemeContext);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  if (authLoading) return <SplashScreen />;

  return (
    <>
      <StatusBar barStyle={user ? (theme === 'dark' ? 'light-content' : 'dark-content') : 'dark-content'} />
      <NavigationContainer>
        {user ? <AppStack /> : <AuthStack />}
      </NavigationContainer>
    </>
  );
};

// ---------- Root App ----------
export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

// ---------- Styles (Q5: Professional UI) ----------
const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  splashContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#6c5ce7' },
  splashTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginTop: 20 },
  authScroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20 },
  authHeader: { alignItems: 'center', marginBottom: 40 },
  authTitle: { fontSize: 32, fontWeight: 'bold', marginTop: 20 },
  authSubtitle: { fontSize: 16, marginTop: 5 },
  authForm: { width: '100%' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, paddingVertical: 12, marginBottom: 15, fontSize: 16 },
  authLink: { textAlign: 'center', marginTop: 20, fontSize: 14 },
  button: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginVertical: 8 },
  primaryButton: { backgroundColor: '#6c5ce7' },
  secondaryButton: { backgroundColor: '#f0f0f0' },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  homeScroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 20 },
  homeHeader: { alignItems: 'center', marginBottom: 30 },
  profileCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#6c5ce720', justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  welcomeText: { fontSize: 24, fontWeight: '600' },
  userEmail: { fontSize: 16, marginTop: 5 },
  infoCard: { padding: 20, borderRadius: 20, marginBottom: 30, alignItems: 'center' },
  infoTitle: { fontSize: 20, fontWeight: 'bold', marginTop: 15, marginBottom: 10 },
  infoText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  card: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  notesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20 },
  screenTitle: { fontSize: 28, fontWeight: 'bold' },
  addButton: { padding: 5 },
  notesList: { paddingHorizontal: 20, paddingBottom: 20 },
  noteCard: { marginBottom: 12 },
  noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  noteTitle: { fontSize: 18, fontWeight: '600', flex: 1 },
  noteDesc: { fontSize: 14, marginBottom: 8, lineHeight: 20 },
  noteTime: { fontSize: 11 },
  emptyText: { textAlign: 'center', marginTop: 40, fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  modalInput: { borderRadius: 12, paddingHorizontal: 15, paddingVertical: 12, marginBottom: 15, fontSize: 16 },
  modalTextArea: { minHeight: 100, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  modalButton: { flex: 1, marginHorizontal: 5 },
  settingsScroll: { paddingHorizontal: 20, paddingBottom: 30 },
  settingsCard: { padding: 20, borderRadius: 20 },
  label: { fontSize: 16, fontWeight: '500', marginBottom: 8, marginTop: 12 },
  settingInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, paddingVertical: 12, fontSize: 16 },
  themeOptions: { flexDirection: 'row', marginTop: 10, marginBottom: 20 },
  themeOption: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, backgroundColor: '#f0f0f0', marginHorizontal: 5 },
  themeOptionSelected: { backgroundColor: '#6c5ce7' },
  themeOptionText: { fontWeight: '500' },
  settingsButtons: { marginTop: 10 },
  settingsBtn: { marginVertical: 6 },
  messageText: { textAlign: 'center', marginTop: 15, color: '#6c5ce7', fontWeight: '500' },
  exploreScroll: { paddingHorizontal: 20, paddingBottom: 30 },
  weatherCard: { padding: 20, borderRadius: 20, marginBottom: 25 },
  weatherSearch: { flexDirection: 'row', marginBottom: 20 },
  cityInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, paddingVertical: 10, marginRight: 10, fontSize: 16 },
  weatherBtn: { paddingHorizontal: 10 },
  weatherInfo: { alignItems: 'center' },
  weatherCity: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  weatherTemp: { fontSize: 48, fontWeight: 'bold', marginBottom: 8 },
  weatherCondition: { fontSize: 18 },
  showsList: { marginTop: 5 },
  showCard: { flexDirection: 'row', marginBottom: 15, padding: 12 },
  showImage: { width: 80, height: 120, borderRadius: 12, marginRight: 15 },
  showInfo: { flex: 1, justifyContent: 'center' },
  showTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  showRating: { fontSize: 13, marginBottom: 4 },
  showDesc: { fontSize: 12, lineHeight: 16 },
  loader: { marginVertical: 30 },
  errorText: { textAlign: 'center', marginVertical: 20, fontSize: 14 },
  detailsScroll: { paddingBottom: 30 },
  detailImage: { width: '100%', height: 400, resizeMode: 'cover' },
  detailContent: { padding: 20 },
  detailTitle: { fontSize: 28, fontWeight: 'bold', marginBottom: 8 },
  detailRating: { fontSize: 16, marginBottom: 8 },
  detailGenre: { fontSize: 16, marginBottom: 8 },
  detailStatus: { fontSize: 16, marginBottom: 16 },
  detailSummaryTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, marginTop: 10 },
  detailSummary: { fontSize: 16, lineHeight: 24 },
});