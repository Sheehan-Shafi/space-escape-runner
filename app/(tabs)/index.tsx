import React, { useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const SHIP_WIDTH = 90;
const SHIP_HEIGHT = 60;
const ASTEROID_SIZE = 50;
const ASTEROID_SPEED = 4;
const MOVE_STEP = 25;
const GAME_AREA_HEIGHT = 520;
const SHIP_BOTTOM_GAP = 20;
const HIGH_SCORE_KEY = 'space_escape_runner_high_score';

export default function App() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const initialShipX = width / 2 - SHIP_WIDTH / 2;
  const shipY = GAME_AREA_HEIGHT - SHIP_HEIGHT - SHIP_BOTTOM_GAP;

  const [shipX, setShipX] = useState(initialShipX);
  const [asteroidX, setAsteroidX] = useState(getRandomAsteroidX());
  const [asteroidY, setAsteroidY] = useState(-ASTEROID_SIZE);

  const animationFrameId = useRef(null);

  function getRandomAsteroidX() {
    return Math.random() * (width - ASTEROID_SIZE - 40);
  }

  const loadHighScore = async () => {
    try {
      const savedHighScore = await AsyncStorage.getItem(HIGH_SCORE_KEY);

      if (savedHighScore !== null) {
        setHighScore(Number(savedHighScore));
      }
    } catch (error) {
      console.log('Error loading high score:', error);
    }
  };

  const saveHighScore = async (newHighScore) => {
    try {
      await AsyncStorage.setItem(HIGH_SCORE_KEY, String(newHighScore));
      setHighScore(newHighScore);
    } catch (error) {
      console.log('Error saving high score:', error);
    }
  };

  useEffect(() => {
    loadHighScore();
  }, []);

  const moveLeft = () => {
    if (!gameStarted || gameOver) return;

    setShipX((previousX) => {
      const newX = previousX - MOVE_STEP;
      return Math.max(0, newX);
    });
  };

  const moveRight = () => {
    if (!gameStarted || gameOver) return;

    setShipX((previousX) => {
      const newX = previousX + MOVE_STEP;
      return Math.min(width - SHIP_WIDTH - 40, newX);
    });
  };

  const resetGameState = () => {
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    setShipX(initialShipX);
    setAsteroidX(getRandomAsteroidX());
    setAsteroidY(-ASTEROID_SIZE);
  };

  const startGame = () => {
    resetGameState();
  };

  const restartGame = () => {
    resetGameState();
  };

  useEffect(() => {
    if (!gameStarted || gameOver) {
      return;
    }

    const gameLoop = () => {
      setAsteroidY((previousY) => {
        const newY = previousY + ASTEROID_SPEED;

        const collisionHappened = checkCollision(
          asteroidX,
          newY,
          ASTEROID_SIZE,
          ASTEROID_SIZE,
          shipX,
          shipY,
          SHIP_WIDTH,
          SHIP_HEIGHT
        );

        if (collisionHappened) {
          setGameOver(true);
          setGameStarted(false);

          if (score > highScore) {
            saveHighScore(score);
          }

          return previousY;
        }

        if (newY > GAME_AREA_HEIGHT) {
          const updatedScore = score + 1;
          setScore(updatedScore);

          if (updatedScore > highScore) {
            saveHighScore(updatedScore);
          }

          setAsteroidX(getRandomAsteroidX());
          return -ASTEROID_SIZE;
        }

        return newY;
      });

      animationFrameId.current = requestAnimationFrame(gameLoop);
    };

    animationFrameId.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [gameStarted, gameOver, asteroidX, shipX, score, highScore]);

  function checkCollision(
    asteroidLeft,
    asteroidTop,
    asteroidWidth,
    asteroidHeight,
    shipLeft,
    shipTop,
    shipWidth,
    shipHeight
  ) {
    const asteroidRight = asteroidLeft + asteroidWidth;
    const asteroidBottom = asteroidTop + asteroidHeight;

    const shipRight = shipLeft + shipWidth;
    const shipBottom = shipTop + shipHeight;

    const noOverlap =
      asteroidRight < shipLeft ||
      asteroidLeft > shipRight ||
      asteroidBottom < shipTop ||
      asteroidTop > shipBottom;

    return !noOverlap;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Space Escape Runner</Text>

        <View style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>
            {gameOver ? 'Final Score' : 'Current Score'}
          </Text>
          <Text style={styles.scoreValue}>{score}</Text>

          <Text style={styles.highScoreLabel}>High Score</Text>
          <Text style={styles.highScoreValue}>{highScore}</Text>
        </View>

        <View style={styles.gameArea}>
          <View
            style={[
              styles.asteroid,
              {
                left: asteroidX,
                top: asteroidY,
              },
            ]}
          />

          <View
            style={[
              styles.spaceship,
              {
                left: shipX,
                bottom: SHIP_BOTTOM_GAP,
              },
            ]}
          >
            <View style={styles.shipTopWing} />
            <View style={styles.shipBody}>
              <View style={styles.shipWindow} />
            </View>
            <View style={styles.shipLeftWing} />
            <View style={styles.shipRightWing} />
            <View style={styles.shipFlame} />
          </View>

          {gameOver && (
            <View style={styles.gameOverBox}>
              <Text style={styles.gameOverText}>Game Over</Text>
              <Text style={styles.finalScoreText}>Final Score: {score}</Text>

              <TouchableOpacity style={styles.restartButton} onPress={restartGame}>
                <Text style={styles.restartButtonText}>Restart Game</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.controlButton} onPress={moveLeft}>
            <Text style={styles.controlButtonText}>Move Left</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlButton} onPress={moveRight}>
            <Text style={styles.controlButtonText}>Move Right</Text>
          </TouchableOpacity>
        </View>

        {!gameStarted && !gameOver && (
          <TouchableOpacity style={styles.button} onPress={startGame}>
            <Text style={styles.buttonText}>Start Game</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B1020',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 24,
    paddingHorizontal: 20,
    backgroundColor: '#0B1020',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 20,
    letterSpacing: 0.5,
  },
  scoreCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#151B2F',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24304D',
  },
  scoreLabel: {
    fontSize: 16,
    color: '#A9B4D0',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: '700',
    color: '#6EE7FF',
    marginBottom: 14,
  },
  highScoreLabel: {
    fontSize: 15,
    color: '#94A3B8',
    marginBottom: 6,
  },
  highScoreValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FACC15',
  },
  gameArea: {
    width: '100%',
    height: GAME_AREA_HEIGHT,
    backgroundColor: '#0F172A',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#24304D',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 20,
  },
  asteroid: {
    position: 'absolute',
    width: ASTEROID_SIZE,
    height: ASTEROID_SIZE,
    borderRadius: ASTEROID_SIZE / 2,
    backgroundColor: '#8B7E74',
    borderWidth: 3,
    borderColor: '#C2B8B0',
  },
  spaceship: {
    position: 'absolute',
    width: SHIP_WIDTH,
    height: SHIP_HEIGHT,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  shipTopWing: {
    width: 22,
    height: 12,
    backgroundColor: '#60A5FA',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    marginBottom: 2,
  },
  shipBody: {
    width: 44,
    height: 26,
    backgroundColor: '#E2E8F0',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  shipWindow: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#0EA5E9',
  },
  shipLeftWing: {
    position: 'absolute',
    left: 8,
    top: 22,
    width: 22,
    height: 14,
    backgroundColor: '#94A3B8',
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 10,
    transform: [{ rotate: '-18deg' }],
  },
  shipRightWing: {
    position: 'absolute',
    right: 8,
    top: 22,
    width: 22,
    height: 14,
    backgroundColor: '#94A3B8',
    borderTopRightRadius: 8,
    borderBottomRightRadius: 10,
    transform: [{ rotate: '18deg' }],
  },
  shipFlame: {
    width: 14,
    height: 16,
    backgroundColor: '#F97316',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    marginTop: 2,
  },
  gameOverBox: {
    position: 'absolute',
    top: '35%',
    alignSelf: 'center',
    backgroundColor: '#111827',
    paddingVertical: 20,
    paddingHorizontal: 28,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
  },
  gameOverText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  finalScoreText: {
    fontSize: 18,
    color: '#6EE7FF',
    fontWeight: '600',
    marginBottom: 16,
  },
  restartButton: {
    backgroundColor: '#22C55E',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  restartButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  controlsRow: {
    width: '100%',
    maxWidth: 320,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  controlButton: {
    flex: 1,
    backgroundColor: '#1E293B',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  button: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#4F46E5',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});