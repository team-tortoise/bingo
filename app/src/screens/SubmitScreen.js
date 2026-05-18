import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { commonStyles, colors } from '../styles/theme';
import socketService from '../services/socket';

export default function SubmitScreen({ route, navigation }) {
  const { code, playerId, playerName, isHost, gridSize, threshold } = route.params;
  const [squareText, setSquareText] = useState('');
  const [squares, setSquares] = useState([]);
  const [canStart, setCanStart] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    const onSquaresUpdated = ({ squares: updated, count, canStart: ready }) => {
      setSquares(updated);
      setCanStart(ready);
    };

    const onGameStarted = ({ card, gridSize: size }) => {
      navigation.replace('Game', {
        code,
        playerId,
        playerName,
        card,
        gridSize: size,
        isHost,
      });
    };

    socketService.on('squares_updated', onSquaresUpdated);
    socketService.on('game_started', onGameStarted);

    return () => {
      socketService.off('squares_updated', onSquaresUpdated);
      socketService.off('game_started', onGameStarted);
    };
  }, [code, playerId, playerName, isHost, navigation]);

  const handleSubmit = async () => {
    const text = squareText.trim();
    if (!text || isSubmitting) return;

    setIsSubmitting(true);
    const response = await socketService.emit('submit_square', { code, text });
    setIsSubmitting(false);

    if (response.success) {
      setSquareText('');
      inputRef.current?.focus();
    } else {
      Alert.alert('Oops', response.error || 'Failed to submit');
    }
  };

  const handleStartGame = async () => {
    const response = await socketService.emit('start_game', { code });
    if (!response.success) {
      Alert.alert('Error', response.error || 'Failed to start game');
    }
  };

  const progress = Math.min(squares.length / threshold, 1);

  return (
    <KeyboardAvoidingView
      style={commonStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ padding: 20, flex: 1 }}>
        {/* Progress */}
        <View style={commonStyles.card}>
          <Text style={styles.progressLabel}>
            {squares.length} / {threshold} squares submitted
          </Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          {canStart && isHost && (
            <TouchableOpacity
              style={[commonStyles.button, { backgroundColor: colors.success, marginTop: 12 }]}
              onPress={handleStartGame}
            >
              <Text style={commonStyles.buttonText}>🎉 Start Game!</Text>
            </TouchableOpacity>
          )}
          {canStart && !isHost && (
            <Text style={[styles.waitText]}>Waiting for host to start the game...</Text>
          )}
        </View>

        {/* Submit Input */}
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
            style={[commonStyles.input, { flex: 1, marginBottom: 0, marginRight: 8 }]}
            placeholder="Something that could happen..."
            placeholderTextColor={colors.textLight}
            value={squareText}
            onChangeText={setSquareText}
            maxLength={100}
            onSubmitEditing={handleSubmit}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[commonStyles.button, { width: 60, marginBottom: 0, paddingHorizontal: 0 }, isSubmitting && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text style={commonStyles.buttonText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Submitted Squares */}
        <Text style={[commonStyles.title, { fontSize: 16, marginTop: 16, marginBottom: 8 }]}>
          Submissions
        </Text>
        <FlatList
          data={[...squares].reverse()}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.squareItem}>
              <Text style={styles.squareText}>{item.text}</Text>
              <Text style={styles.submitterText}>— {item.submitterName}</Text>
            </View>
          )}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  progressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 4,
  },
  waitText: {
    textAlign: 'center',
    color: colors.textLight,
    marginTop: 8,
    fontStyle: 'italic',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  squareItem: {
    backgroundColor: colors.card,
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  squareText: {
    fontSize: 15,
    color: colors.text,
  },
  submitterText: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 4,
  },
});
