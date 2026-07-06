import { Drawer } from 'expo-router/drawer';
import { View, StyleSheet, TouchableOpacity, Text, Image } from 'react-native';
import { DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../hooks/useSync';

function CustomDrawerContent(props: any) {
  const { signOut } = useAuth();
  const { isOnline, pendentes } = useSync();

  return (
    <View style={{ flex: 1, backgroundColor: '#0F172A' }}>
      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 0 }}>
        <View style={s.drawerHeader}>
          <View style={s.logoRow}>
            <Image
              source={require('../../../assets/images/logo.png')}
              style={s.drawerLogoImg}
              resizeMode="contain"
            />
            <Text style={s.drawerLogo}>SGA</Text>
          </View>
          <View style={s.statusRow}>
            <View style={[s.statusDot, isOnline ? s.dotOnline : s.dotOffline]} />
            <Text style={s.statusText}>{isOnline ? 'Online' : 'Offline'}</Text>
            {pendentes > 0 && (
              <View style={s.badgePendente}>
                <Text style={s.badgeText}>{pendentes}</Text>
              </View>
            )}
          </View>
        </View>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View style={s.logoutSection}>
        <TouchableOpacity style={s.logoutButton} onPress={signOut}>
          <Ionicons name="log-out-outline" size={22} color="#F87171" />
          <Text style={s.logoutText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function DrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: true,
        drawerActiveTintColor: '#38BDF8',
        drawerInactiveTintColor: '#94A3B8',
        drawerStyle: { backgroundColor: '#0F172A' },
        drawerLabelStyle: { fontSize: 15, fontWeight: '600' },
        headerStyle: { backgroundColor: '#0F172A' },
        headerTintColor: '#F1F5F9',
        headerTitle: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image
              source={require('../../../assets/images/logo.png')}
              style={{ width: 28, height: 28 }}
              resizeMode="contain"
            />
            <Text style={{ color: '#F1F5F9', fontSize: 18, fontWeight: '700' }}>SGA</Text>
          </View>
        ),
      }}
    >
      <Drawer.Screen
        name="index"
        options={{ drawerItemStyle: { display: 'none' }, title: '' }}
      />
      <Drawer.Screen
        name="licenciamentos"
        options={{
          drawerLabel: 'Licenciamentos',
          title: 'Licenciamentos',
          drawerIcon: ({ color }) => (
            <Ionicons name="document-text-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="fiscalizacoes"
        options={{
          drawerLabel: 'Fiscalizações',
          title: 'Fiscalizações',
          drawerIcon: ({ color }) => (
            <Ionicons name="shield-checkmark-outline" size={22} color={color} />
          ),
        }}
      />
    </Drawer>
  );
}

const s = StyleSheet.create({
  drawerHeader: {
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: '#1E293B', marginBottom: 8,
  },
  drawerLogo: { fontSize: 30, fontWeight: '900', color: '#38BDF8', letterSpacing: -1 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  drawerLogoImg: { width: 40, height: 40 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  dotOnline: { backgroundColor: '#34D399' },
  dotOffline: { backgroundColor: '#F87171' },
  statusText: { fontSize: 12, color: '#94A3B8' },
  badgePendente: {
    backgroundColor: '#F59E0B', borderRadius: 10,
    paddingHorizontal: 6, paddingVertical: 1, marginLeft: 4,
  },
  badgeText: { fontSize: 11, color: '#FFF', fontWeight: '700' },
  logoutSection: { padding: 20, borderTopWidth: 1, borderTopColor: '#1E293B', marginBottom: 20 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoutText: { color: '#F87171', fontSize: 16, fontWeight: '600' },
});