import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { commonStyles, colors } from '../styles/theme';
import socketService from '../services/socket';

export default function HomeScreen({ navigation }) {
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreate = async () => {
    const name = playerName.trim();
    if (!name) {
      Alert.alert('Name Required', 'Please enter your name to continue.');
      return;
    }

    setIsLoading(true);
    socketService.connect();
    const response = await socketService.emit('create_session', {
      playerName: name,
      gridSize: 5,
    });
    setIsLoading(false);

    if (response.success) {
      navigation.navigate('Lobby', {
        session: response.session,
        playerId: response.playerId,
        playerName: name,
        isHost: true,
      });
    } else {
      Alert.alert('Error', response.error || 'Failed to create session');
    }
  };

  const handleJoin = async () => {
    const name = playerName.trim();
    const code = joinCode.trim().toUpperCase();

    if (!name) {
      Alert.alert('Name Required', 'Please enter your name to continue.');
      return;
    }
    if (!code) {
      Alert.alert('Code Required', 'Please enter a game code to join.');
      return;
    }

    setIsLoading(true);
    socketService.connect();
    const response = await socketService.emit('join_session', {
      code,
      playerName: name,
    });
    setIsLoading(false);

    if (response.success) {
      navigation.navigate('Lobby', {
        session: response.session,
        playerId: response.playerId,
        playerName: name,
        isHost: false,
      });
    } else {
      Alert.alert('Error', response.error || 'Failed to join session');
    }
  };

  return (
    <KeyboardAvoidingView
      style={commonStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={commonStyles.centered}>
        <Text style={[commonStyles.title, { fontSize: 42, marginBottom: 4 }]}>🎯 BINGO</Text>
        <Text style={commonStyles.subtitle}>Create custom bingo with friends</Text>

        <View style={commonStyles.card}>
          <TextInput
            style={commonStyles.input}
            placeholder="Your Name"
            placeholderTextColor={colors.textLight}
            value={playerName}
            onChangeText={setPlayerName}
            maxLength={20}
            autoCapitalize="words"
          />

          <TouchableOpacity style={[commonStyles.button, isLoading && { opacity: 0.6 }]} onPress={handleCreate} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={commonStyles.buttonText}>Create New Game</Text>}
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
            <Text style={{ marginHorizontal: 12, color: colors.textLight }}>OR</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          </View>

          <TextInput
            style={commonStyles.input}
            placeholder="Game Code (e.g. ABC123)"
            placeholderTextColor={colors.textLight}
            value={joinCode}
            onChangeText={setJoinCode}
            maxLength={6}
            autoCapitalize="characters"
          />

          <TouchableOpacity style={[commonStyles.buttonSecondary, isLoading && { opacity: 0.6 }]} onPress={handleJoin} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color={colors.primary} /> : <Text style={commonStyles.buttonTextSecondary}>Join Game</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
