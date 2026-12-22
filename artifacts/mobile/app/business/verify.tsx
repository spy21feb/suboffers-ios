import { CameraView, useCameraPermissions } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  getGetBusinessDashboardQueryKey,
  getGetBusinessCouponsQueryKey,
  useGetBusinessClaim,
  useVerifyBusinessClaim,
} from '@workspace/api-client-react';
import { ActionButton, AppHeader, EmptyState, ErrorState, LoadingState, Screen } from '@/components/AppUI';
import { useAppContext } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { apiData, Claim } from '@/lib/models';
import {
  isBusinessClaimRedeemed,
  parseClaimCode,
  redeemBusinessClaim,
} from '@/lib/business-flows';

interface ClaimDetails extends Claim {
  listing_title?: string;
  visitor_name?: string;
  visitor_phone?: string;
  visitor_email?: string;
  verified_by_name?: string;
}

export default function VerifyClaimScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const { user } = useAppContext();
  const { code: initialCode } = useLocalSearchParams<{ code?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanPaused, setScanPaused] = useState(false);
  const [code, setCode] = useState(typeof initialCode === 'string' ? initialCode : '');
  const [lookupCode, setLookupCode] = useState(typeof initialCode === 'string' ? initialCode : '');
  const query = useGetBusinessClaim(
    { code: lookupCode },
    { query: { enabled: user?.role === 'business' && Boolean(lookupCode) } },
  );
  const verify = useVerifyBusinessClaim();
  const claim = apiData<{ claim?: ClaimDetails }>(query.data)?.claim;

  useEffect(() => {
    if (initialCode && initialCode !== lookupCode) {
      setCode(initialCode);
      setLookupCode(initialCode);
    }
  }, [initialCode, lookupCode]);

  const submitLookup = () => {
    const cleaned = parseClaimCode(code);
    if (!cleaned) {
      Alert.alert('Enter a claim code', 'The code should contain 4 to 16 letters or numbers.');
      return;
    }
    setCode(cleaned);
    setLookupCode(cleaned);
  };

  const onBarcode = ({ data }: { data: string }) => {
    if (scanPaused) return;
    const scannedCode = parseClaimCode(data);
    if (!scannedCode) return;
    setScanPaused(true);
    setCameraOpen(false);
    setCode(scannedCode);
    setLookupCode(scannedCode);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const confirmRedemption = () => {
    if (!claim?.id || isBusinessClaimRedeemed(claim.status)) return;
    Alert.alert(
      'Confirm redemption?',
      'This marks the visitor’s claim as redeemed and cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              const redeemed = await redeemBusinessClaim(
                claim.id as number,
                (claimId) => verify.mutateAsync({ data: { claim_id: claimId } }),
              );
              if (!redeemed) return;
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await Promise.all([
                query.refetch(),
                queryClient.invalidateQueries({ queryKey: getGetBusinessDashboardQueryKey() }),
                queryClient.invalidateQueries({ queryKey: getGetBusinessCouponsQueryKey() }),
              ]);
              Alert.alert('Claim redeemed', 'The claim has been marked as used.');
            } catch (error) {
              Alert.alert('Could not verify claim', error instanceof Error ? error.message : 'Please try again.');
            }
          },
        },
      ],
    );
  };

  if (!user || user.role !== 'business') {
    return (
      <Screen>
        <AppHeader title="Verify a claim" subtitle="Business account access is required." />
        <EmptyState title="Sign in as a business" message="Only a business can verify claims for its own offers." icon="briefcase" />
        <ActionButton label="Business sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { next: '/business/verify' } })} />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="Verify a claim" subtitle="Scan a visitor’s QR code or enter the code manually." />
      <View style={[styles.scanCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {cameraOpen && permission?.granted ? (
          <View style={styles.cameraWrap}>
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanPaused ? undefined : onBarcode}
            />
              <View style={[styles.scanOverlay, { backgroundColor: colors.scrim }]}>
              <View style={[styles.scanFrame, { borderColor: colors.primary }]} />
              <Text style={[styles.cameraHint, { backgroundColor: colors.scrim, color: colors.primaryForeground }]}>
                Place the QR code inside the frame
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.cameraPlaceholder, { backgroundColor: colors.secondary }]}>
            <Feather name="maximize" size={26} color={colors.primary} />
            <Text style={[styles.cameraPlaceholderText, { color: colors.secondaryForeground }]}>Camera QR scanner</Text>
          </View>
        )}
        {cameraOpen ? (
          <ActionButton label="Close scanner" icon="x" secondary onPress={() => setCameraOpen(false)} />
        ) : permission?.granted ? (
          <ActionButton
            label="Open camera"
            icon="camera"
            onPress={() => {
              setScanPaused(false);
              setCameraOpen(true);
            }}
          />
        ) : permission?.status === 'denied' && !permission.canAskAgain && Platform.OS !== 'web' ? (
          <ActionButton
            label="Open settings"
            icon="settings"
            secondary
            onPress={() => void Linking.openSettings().catch(() => Alert.alert('Settings unavailable', 'Enter the claim code below instead.'))}
          />
        ) : (
          <ActionButton
            label="Allow camera access"
            icon="camera"
            secondary
            onPress={() => void requestPermission()}
          />
        )}
      </View>
      <View style={[styles.codeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.inputLabel, { color: colors.foreground }]}>Claim code</Text>
        <TextInput
          accessibilityLabel="Claim code"
          autoCapitalize="characters"
          autoCorrect={false}
          value={code}
          onChangeText={setCode}
          onSubmitEditing={submitLookup}
          placeholder="e.g. P7XAC6B8"
          placeholderTextColor={colors.mutedForeground}
          style={[styles.codeInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
          testID="claim-code-input"
        />
        <ActionButton label="Find claim" icon="search" onPress={submitLookup} testID="find-claim" />
      </View>

      {lookupCode && query.isLoading ? (
        <LoadingState label="Finding claim…" />
      ) : lookupCode && query.isError ? (
        <ErrorState message={query.error instanceof Error ? query.error.message : 'No claim found for this code.'} onRetry={() => void query.refetch()} />
      ) : claim ? (
        <View style={[styles.claimResult, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.resultHeading}>
            <Text style={[styles.resultTitle, { color: colors.foreground }]}>{claim.listing_title ?? 'Claimed offer'}</Text>
            <Text style={[styles.resultStatus, { color: isBusinessClaimRedeemed(claim.status) ? colors.success : colors.warning }]}>
              {isBusinessClaimRedeemed(claim.status) ? 'Redeemed' : 'Pending'}
            </Text>
          </View>
          <Text style={[styles.resultMeta, { color: colors.mutedForeground }]}>{claim.visitor_name ?? 'Visitor'}</Text>
          <Text style={[styles.resultMeta, { color: colors.mutedForeground }]}>{claim.visitor_phone ?? claim.visitor_email ?? ''}</Text>
          <Text selectable style={[styles.resultCode, { color: colors.primary }]}>{claim.claim_code ?? lookupCode}</Text>
          {isBusinessClaimRedeemed(claim.status) ? (
            <Text style={[styles.resultMeta, { color: colors.success }]}>
              {claim.verified_by_name ? `Redeemed by ${claim.verified_by_name}.` : 'This claim has already been redeemed.'}
            </Text>
          ) : (
            <ActionButton
              label="Confirm redemption"
              icon="check"
              loading={verify.isPending}
              onPress={confirmRedemption}
              testID="confirm-redemption"
            />
          )}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scanCard: { borderWidth: 1, borderRadius: 18, padding: 13, gap: 12 },
  cameraWrap: { height: 245, overflow: 'hidden', borderRadius: 14 },
  camera: { flex: 1 },
  scanOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 12 },
  scanFrame: { width: 190, height: 190, borderWidth: 2, borderRadius: 22 },
  cameraHint: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, fontFamily: 'Poppins_500Medium', fontSize: 10 },
  cameraPlaceholder: { height: 140, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  cameraPlaceholderText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  codeCard: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 11 },
  inputLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  codeInput: { minHeight: 50, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, fontFamily: 'Poppins_700Bold', fontSize: 16, letterSpacing: 2 },
  claimResult: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 9 },
  resultHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  resultTitle: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 15 },
  resultStatus: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  resultMeta: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  resultCode: { fontFamily: 'Poppins_700Bold', fontSize: 22, letterSpacing: 3 },
});
