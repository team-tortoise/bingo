import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView, useWindowDimensions,
} from 'react-native';
import { colors } from '../styles/theme';
import socketService from '../services/socket';

const SCREEN_PADDING = 16;

export default function GameScreen({ route, navigation }) {
  const { code, playerId, playerName, card: initialCard, gridSize, isHost } = route.params;
  const [card, setCard] = useState(initialCard);
  const [marked, setMarked] = useState(() => {
    const m = new Array(gridSize * gridSize).fill(false);
    const center = Math.floor((gridSize * gridSize) / 2);
    m[center] = true; // FREE space
    return m;
  });
  const [winLine, setWinLine] = useState(null);
  const [gameOver, setGameOver] = useState(false);

  const { width: screenWidth } = useWindowDimensions();
  const cellSize = (screenWidth - SCREEN_PADDING * 2 - (gridSize - 1) * 4) / gridSize;

  useEffect(() => {
    const onBingoDeclared = ({ winnerId, winnerName, winLine: line, leaderboard }) => {
      setGameOver(true);
      if (winnerId === playerId) {
        setWinLine(line);
        Alert.alert('🎉 BINGO!', 'You got BINGO!', [
          { text: 'View Leaderboard', onPress: () => goToLeaderboard(leaderboard) },
        ]);
      } else {
        Alert.alert('Game Over', `${winnerName} got BINGO!`, [
          { text: 'View Leaderboard', onPress: () => goToLeaderboard(leaderboard) },
        ]);
      }
    };

    const onGameStarted = ({ card: newCard }) => {
      // New round started
      setCard(newCard);
      const m = new Array(gridSize * gridSize).fill(false);
      const center = Math.floor((gridSize * gridSize) / 2);
      m[center] = true;
      setMarked(m);
      setWinLine(null);
      setGameOver(false);
    };

    socketService.on('bingo_declared', onBingoDeclared);
    socketService.on('game_started', onGameStarted);

    return () => {
      socketService.off('bingo_declared', onBingoDeclared);
      socketService.off('game_started', onGameStarted);
    };
  }, [playerId, gridSize, goToLeaderboard]);

  const goToLeaderboard = useCallback((leaderboard) => {
    navigation.navigate('Leaderboard', {
      code,
      playerId,
      isHost,
      leaderboard,
    });
  }, [code, playerId, isHost, navigation]);

  const handleMark = useCallback(async (index) => {
    if (gameOver) return;
    const center = Math.floor((gridSize * gridSize) / 2);
    if (index === center) return; // Can't unmark FREE

    const response = await socketService.emit('mark_square', { code, index });
    if (response.success) {
      setMarked(response.marked);
    }
  }, [code, gridSize, gameOver]);

  const renderCell = (index) => {
    const isCenter = index === Math.floor((gridSize * gridSize) / 2);
    const isMarked = marked[index];
    const isWin = winLine && winLine.includes(index);

    let bgColor = colors.unmarked;
    if (isCenter) bgColor = colors.free;
    else if (isWin) bgColor = colors.winHighlight;
    else if (isMarked) bgColor = colors.marked;

    const textColor = isMarked || isCenter ? '#FFFFFF' : colors.text;

    return (
      <TouchableOpacity
        key={index}
        style={[
          styles.cell,
          {
            width: cellSize,
            height: cellSize,
            backgroundColor: bgColor,
          },
        ]}
        onPress={() => handleMark(index)}
        activeOpacity={0.7}
        disabled={isCenter}
      >
        <Text
          style={[styles.cellText, { color: textColor, fontSize: cellSize < 70 ? 10 : 12 }]}
          numberOfLines={3}
          adjustsFontSizeToFit
        >
          {card[index]}
        </Text>
        {isMarked && !isCenter && (
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const rows = [];
  for (let r = 0; r < gridSize; r++) {
    const cells = [];
    for (let c = 0; c < gridSize; c++) {
      cells.push(renderCell(r * gridSize + c));
    }
    rows.push(
      <View key={r} style={styles.row}>
        {cells}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎯 BINGO</Text>
        <Text style={styles.headerCode}>Game: {code}</Text>
      </View>

      <View style={styles.grid}>{rows}</View>

      {gameOver && (
        <View style={styles.gameOverBar}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={async () => {
              const res = await socketService.emit('get_leaderboard', { code });
              if (res.success) goToLeaderboard(res.leaderboard);
            }}
          >
            <Text style={styles.actionButtonText}>🏆 Leaderboard</Text>
          </TouchableOpacity>

          {isHost && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.success }]}
              onPress={async () => {
                const res = await socketService.emit('new_round', { code });
                if (!res.success) Alert.alert('Error', res.error);
              }}
            >
              <Text style={styles.actionButtonText}>🔄 New Round</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: SCREEN_PADDING,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text,
  },
  headerCode: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: 4,
  },
  grid: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    margin: 2,
    borderRadius: 6,
    padding: 4,
    position: 'relative',
  },
  cellText: {
    textAlign: 'center',
    fontWeight: '600',
  },
  checkmark: {
    position: 'absolute',
    top: 2,
    right: 4,
  },
  checkmarkText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  gameOverBar: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 12,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
