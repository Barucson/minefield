// Tabuleiro genérico do Campo Minado, usado pelo modo solo e pelo multiplayer.
// Recebe `cells`: [{ state: 'hidden' | 'flag' | 'revealed', value, exploded, tint }].
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors, numberColors } from './theme';

const Cell = memo(function Cell({ cell, size, onPress, onLongPress, disabled }) {
  const revealed = cell.state === 'revealed';
  let content = null;
  if (cell.state === 'flag') content = '🚩';
  else if (revealed && cell.value === -1) content = '💣';
  else if (revealed && cell.value > 0) content = String(cell.value);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      disabled={disabled || revealed}
      style={[
        styles.cell,
        {
          width: size,
          height: size,
          backgroundColor: cell.exploded
            ? colors.danger
            : revealed
              ? colors.cellRevealed
              : colors.cellHidden,
          borderBottomColor: revealed ? '#cbd5e1' : cell.tint ?? '#334155',
          borderBottomWidth: cell.tint ? 4 : 1,
        },
      ]}
    >
      {content && (
        <Text
          style={{
            fontSize: size * 0.5,
            fontWeight: '800',
            color: numberColors[cell.value] ?? colors.text,
          }}
        >
          {content}
        </Text>
      )}
    </Pressable>
  );
});

export default function Board({ rows, cols, cells, onPress, onLongPress, disabled }) {
  const { width, height } = useWindowDimensions();
  const size = Math.floor(Math.min((width - 32) / cols, (height * 0.62) / rows));

  return (
    <View style={styles.board}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: cols }, (_, c) => {
            const i = r * cols + c;
            return (
              <Cell
                key={i}
                cell={cells[i]}
                size={size}
                disabled={disabled}
                onPress={() => onPress?.(i)}
                onLongPress={onLongPress ? () => onLongPress(i) : undefined}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center', borderWidth: 2, borderColor: colors.border, borderRadius: 6, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#94a3b8',
  },
});
