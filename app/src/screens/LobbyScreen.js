import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { commonStyles, colors } from '../styles/theme';
import socketService from '../services/socket';

export default function LobbyScreen({ route, navigation }) {
  const { session: initialSession, playerId, playerName, isHost } = route.params;
  const [session, setSession] = useState(initialSession);

  useEffect(() => {
    const onPlayerJoined = ({ session: updated }) => setSession(updated);
    const onPlayerDisconnected = ({ session: updated }) => setSession(updated);

    socketService.on('player_joined', onPlayerJoined);
    socketService.on('player_disconnected', onPlayerDisconnected);

    return () => {
      socketService.off('player_joined', onPlayerJoined);
      socketService.off('player_disconnected', onPlayerDisconnected);
    };
  }, []);

  const handleStartSubmissions = useCallback(() => {
    navigation.navigate('Submit', {
      code: session.code,
      playerId,
      playerName,
      isHost,
      gridSize: session.gridSize,
      threshold: session.threshold,
    });
  }, [session, playerId, playerName, isHost, navigation]);

  const renderPlayer = ({ item }) => (
    <View style={styles.playerRow}>
      <View style={[styles.statusDot, { backgroundColor: item.connected ? colors.success : colors.textLight }]} />
      <Text style={styles.playerName}>{item.name}</Text>
      {item.id === session.hostId && (
        <View style={commonStyles.badge}>
          <Text style={commonStyles.badgeText}>HOST</Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={commonStyles.container}>
      <View style={{ padding: 20, flex: 1 }}>
        {/* Game Code Display */}
        <View style={[commonStyles.card, { alignItems: 'center' }]}>
          <Text style={styles.codeLabel}>GAME CODE</Text>
          <Text style={styles.codeValue}>{session.code}</Text>
          <Text style={styles.codeHint}>Share this code with friends to join</Text>
        </View>

        {/* Grid Info */}
        <View style={commonStyles.card}>
          <Text style={styles.infoText}>
            📋 {session.gridSize}×{session.gridSize} Grid • {session.threshold} squares needed
          </Text>
        </View>

        {/* Players List */}
        <Text style={[commonStyles.title, { fontSize: 18, marginBottom: 12 }]}>
          Players ({session.players.length})
        </Text>
        <FlatList
          data={session.players}
          keyExtractor={(item) => item.id}
          renderItem={renderPlayer}
          style={{ flex: 1 }}
        />

        {/* Action Button */}
        <TouchableOpacity style={commonStyles.button} onPress={handleStartSubmissions}>
          <Text style={commonStyles.buttonText}>
            Start Submitting Squares →
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  codeLabel: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '600',
    letterSpacing: 2,
  },
  codeValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 8,
    marginVertical: 8,
  },
  codeHint: {
    fontSize: 13,
    color: colors.textLight,
  },
  infoText: {
    fontSize: 15,
    color: colors.text,
    textAlign: 'center',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  playerName: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
});
