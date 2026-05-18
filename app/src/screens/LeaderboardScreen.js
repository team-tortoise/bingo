import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { commonStyles, colors } from '../styles/theme';
import socketService from '../services/socket';

export default function LeaderboardScreen({ route, navigation }) {
  const { code, playerId, isHost, leaderboard } = route.params;

  useEffect(() => {
    const onGameStarted = () => {
      navigation.navigate('Game');
    };
    socketService.on('game_started', onGameStarted);
    return () => socketService.off('game_started', onGameStarted);
  }, [navigation]);

  const handleNewRound = async () => {
    const res = await socketService.emit('new_round', { code });
    if (res.success) {
      // game_started event will navigate us back
    }
  };

  const getMedalEmoji = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
  };

  return (
    <View style={commonStyles.container}>
      <View style={{ padding: 20, flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.trophy}>🏆</Text>
          <Text style={commonStyles.title}>Leaderboard</Text>
        </View>

        <FlatList
          data={leaderboard}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <View
              style={[
                styles.row,
                item.id === playerId && styles.rowHighlight,
              ]}
            >
              <Text style={styles.rank}>{getMedalEmoji(index)}</Text>
              <Text style={[styles.name, item.id === playerId && styles.nameHighlight]}>
                {item.name}
                {item.id === playerId ? ' (You)' : ''}
              </Text>
              <View style={styles.scoreContainer}>
                <Text style={styles.score}>{item.score}</Text>
                <Text style={styles.scoreLabel}>wins</Text>
              </View>
            </View>
          )}
          style={{ flex: 1 }}
        />

        <View style={styles.actions}>
          {isHost && (
            <TouchableOpacity
              style={[commonStyles.button, { backgroundColor: colors.success }]}
              onPress={handleNewRound}
            >
              <Text style={commonStyles.buttonText}>🔄 Play Another Round</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={commonStyles.buttonSecondary}
            onPress={() => navigation.popToTop()}
          >
            <Text style={commonStyles.buttonTextSecondary}>Leave Game</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  trophy: {
    fontSize: 48,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  rowHighlight: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  rank: {
    fontSize: 24,
    width: 48,
    textAlign: 'center',
  },
  name: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  nameHighlight: {
    color: colors.primary,
    fontWeight: '700',
  },
  scoreContainer: {
    alignItems: 'center',
  },
  score: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  scoreLabel: {
    fontSize: 11,
    color: colors.textLight,
  },
  actions: {
    marginTop: 16,
  },
});
