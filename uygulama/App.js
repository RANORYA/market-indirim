import { useEffect, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, SafeAreaView, StatusBar, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as N from 'expo-notifications';

// KENDİ GitHub adresinle değiştir
const VERI = 'https://raw.githubusercontent.com/KULLANICI/DEPO/main/indirimler.json';
const RENK = { 'BİM': '#c8102e', 'A101': '#007a8a', 'ŞOK': '#8a6d00' };

N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

const gun = (s, saat = 9) => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g, saat); };
const yaz = (s) => gun(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

async function bildirimKur(liste) {
  if (Platform.OS === 'android') await N.setNotificationChannelAsync('default', { name: 'İndirimler', importance: N.AndroidImportance.DEFAULT });
  if (!(await N.requestPermissionsAsync()).granted) return false;
  await N.cancelAllScheduledNotificationsAsync();
  const isler = liste.flatMap((k) => {
    const son = gun(k.bitis); son.setDate(son.getDate() - 1);
    return [
      { date: gun(k.baslangic), title: `${k.market} indirimi başladı`, body: `${k.baslik} (${yaz(k.bitis)} gününe kadar)` },
      { date: son, title: `${k.market} indirimi yarın bitiyor`, body: k.baslik },
    ];
  }).filter((i) => i.date > new Date()).sort((a, b) => a.date - b.date).slice(0, 60);
  for (const { date, title, body } of isler)
    await N.scheduleNotificationAsync({ content: { title, body }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' } });
  return true;
}

export default function App() {
  const [liste, setListe] = useState([]);
  const [secili, setSecili] = useState('Tümü');
  const [durum, setDurum] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function yenile() {
    setYukleniyor(true);
    let veri, not = '';
    try {
      const r = await fetch(VERI);
      if (!r.ok) throw new Error();
      veri = await r.json();
      await AsyncStorage.setItem('liste', JSON.stringify(veri));
    } catch {
      veri = JSON.parse((await AsyncStorage.getItem('liste')) || '[]');
      not = 'Liste indirilemedi, kayıtlı liste gösteriliyor.';
    }
    setListe(veri.filter((k) => gun(k.bitis, 23) >= new Date()));
    try { if (!(await bildirimKur(veri))) not = 'Bildirim için telefon ayarlarından izin ver.'; }
    catch { not = 'Bildirimler kurulamadı.'; }
    setDurum(not);
    setYukleniyor(false);
  }
  useEffect(() => { yenile(); }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', paddingTop: StatusBar.currentHeight }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ flexDirection: 'row', gap: 8, padding: 16 }}>
        {['Tümü', ...Object.keys(RENK)].map((m) => (
          <Pressable key={m} onPress={() => setSecili(m)} style={{ padding: 10, borderBottomWidth: 3, borderColor: secili === m ? RENK[m] || '#222' : 'transparent' }}>
            <Text style={{ fontSize: 17, fontWeight: '700' }}>{m}</Text>
          </Pressable>
        ))}
      </View>
      {!!durum && <Text style={{ paddingHorizontal: 16 }}>{durum}</Text>}
      <FlatList
        data={liste.filter((k) => secili === 'Tümü' || k.market === secili)}
        keyExtractor={(k) => k.id}
        refreshing={yukleniyor} onRefresh={yenile}
        ListEmptyComponent={<Text style={{ padding: 16 }}>Şu an kampanya yok. Yenilemek için aşağı çek.</Text>}
        renderItem={({ item: k }) => (
          <Pressable onPress={() => k.url && Linking.openURL(k.url)} style={{ marginHorizontal: 16, paddingVertical: 14, paddingLeft: 12, borderLeftWidth: 6, borderColor: RENK[k.market], marginBottom: 8 }}>
            <Text style={{ color: RENK[k.market], fontWeight: '800' }}>{k.market}</Text>
            <Text style={{ fontSize: 16, marginVertical: 4 }}>{k.baslik}</Text>
            <Text>{yaz(k.baslangic)} – {yaz(k.bitis)}{k.tahmini ? ' (bitiş tahmini)' : ''}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
