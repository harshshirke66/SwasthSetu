import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, spacing } from '../constants/theme';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function parseYmd(value?: string): { y: number; m: number; d: number } | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [ys, ms, ds] = value.split('-');
  const y = Number(ys);
  const m = Number(ms) - 1;
  const d = Number(ds);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return { y, m, d };
}

function formatDisplay(ymd: string) {
  const p = parseYmd(ymd);
  if (!p) return 'Select date of birth';
  return `${pad(p.d)} ${MONTHS[p.m]} ${p.y}`;
}

type Props = {
  value: string;
  onChange: (ymd: string) => void;
  label?: string;
  maximumDate?: Date;
  yearsCount?: number;
  placeholder?: string;
  fieldStyle?: any;
};

export default function DobPicker({
  value,
  onChange,
  label = 'Date of birth',
  maximumDate = new Date(),
  yearsCount = 100,
  placeholder = 'Select date of birth',
  fieldStyle,
}: Props) {
  const initial = parseYmd(value) || {
    y: maximumDate.getFullYear() - 25,
    m: 0,
    d: 1,
  };
  const [open, setOpen] = useState(false);
  const [y, setY] = useState(initial.y);
  const [m, setM] = useState(initial.m);
  const [d, setD] = useState(initial.d);

  const years = useMemo(() => {
    const maxY = maximumDate.getFullYear();
    const count = yearsCount ?? 100;
    const list: number[] = [];
    for (let i = maxY; i >= maxY - count; i--) list.push(i);
    return list;
  }, [maximumDate, yearsCount]);

  const maxDay = daysInMonth(y, m);
  const safeD = Math.min(d, maxDay);

  const openPicker = () => {
    const p = parseYmd(value) || {
      y: maximumDate.getFullYear(),
      m: maximumDate.getMonth(),
      d: maximumDate.getDate(),
    };
    setY(p.y);
    setM(p.m);
    setD(p.d);
    setOpen(true);
  };

  const confirm = () => {
    const day = Math.min(d, daysInMonth(y, m));
    const ymd = `${y}-${pad(m + 1)}-${pad(day)}`;
    const picked = new Date(ymd + 'T00:00:00');
    if (picked > maximumDate) {
      const t = maximumDate;
      onChange(`${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`);
    } else {
      onChange(ymd);
    }
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={[styles.field, fieldStyle]} onPress={openPicker} activeOpacity={0.85}>
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        <Text style={[styles.fieldText, !value && styles.placeholder]}>
          {formatDisplay(value)}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.inkFaint} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Select date of birth</Text>
            <View style={styles.columns}>
              <Column
                title="Day"
                items={Array.from({ length: maxDay }, (_, i) => String(i + 1))}
                selected={String(safeD)}
                onSelect={(v) => setD(Number(v))}
              />
              <Column
                title="Month"
                items={MONTHS}
                selected={MONTHS[m]}
                onSelect={(v) => setM(MONTHS.indexOf(v))}
              />
              <Column
                title="Year"
                items={years.map(String)}
                selected={String(y)}
                onSelect={(v) => setY(Number(v))}
              />
            </View>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setOpen(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.okBtn} onPress={confirm}>
                <Text style={styles.okText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Column({
  title,
  items,
  selected,
  onSelect,
}: {
  title: string;
  items: string[];
  selected: string;
  onSelect: (v: string) => void;
}) {
  return (
    <View style={styles.col}>
      <Text style={styles.colTitle}>{title}</Text>
      <ScrollView style={styles.colScroll} showsVerticalScrollIndicator={false}>
        {items.map((item) => {
          const active = item === selected;
          return (
            <TouchableOpacity
              key={item}
              style={[styles.colItem, active && styles.colItemActive]}
              onPress={() => onSelect(item)}
            >
              <Text style={[styles.colItemText, active && styles.colItemTextActive]}>{item}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 4 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  fieldText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.ink },
  placeholder: { color: colors.inkFaint, fontWeight: '500' },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    maxHeight: '70%',
  },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  columns: { flexDirection: 'row', gap: 8, height: 220 },
  col: { flex: 1 },
  colTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkFaint,
    textAlign: 'center',
    marginBottom: 6,
  },
  colScroll: { flex: 1 },
  colItem: {
    paddingVertical: 8,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  colItemActive: { backgroundColor: colors.primarySoft },
  colItemText: { fontSize: 14, color: colors.inkSoft, fontWeight: '600' },
  colItemTextActive: { color: colors.primary, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelText: { fontWeight: '700', color: colors.inkSoft },
  okBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  okText: { fontWeight: '800', color: '#FFFFFF' },
});
