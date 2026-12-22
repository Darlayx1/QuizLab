import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiKeyBankPage } from '../components/apibank/ApiKeyBankPage';
import { ApiSettingsCard } from '../components/config/ApiSettingsCard';
import { AppHeader } from '../components/layout/AppHeader';
import { AiErrorModal } from '../components/ui/AiErrorModal';
import { useApiKeyBank } from '../hooks/useApiKeyBank';
import { clearBankStorage } from '../services/apiKeyBankStore';
import type { ApiKeyBankSummary } from '../types/apiKeyBank';

const KEY_1 = 'AIzaSyUiTestKeyOne1111111111111111111';
const KEY_2 = 'AIzaSyUiTestKeyTwo2222222222222222222';
const KEY_3 = 'AIzaSyUiTestKeyThree33333333333333333';

function ApiKeyBankHarness({ onBack = vi.fn() }: { onBack?: () => void }) {
  const bank = useApiKeyBank('gemini-helium');
  return (
    <ApiKeyBankPage
      bank={bank}
      activeModel="gemini-helium"
      backLabel="Kembali ke Konfigurasi"
      onBack={onBack}
    />
  );
}

describe('API Key Bank — Dedicated UI, Vault Lock & App Integrations', () => {
  beforeEach(() => {
    localStorage.clear();
    clearBankStorage();
    vi.restoreAllMocks();
  });

  it('supports adding a single key, bulk importing .env with duplicate filtering, deleting with undo, and switching optimization strategies', async () => {
    render(<ApiKeyBankHarness />);

    expect(
      screen.getByRole('heading', { level: 1, name: /bank api key/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/bank api key masih kosong/i)).toBeInTheDocument();

    // 1. Add first key via modal
    fireEvent.click(screen.getByRole('button', { name: /tambah key pertama/i }));
    const dialog = screen.getByRole('dialog', { name: /tambah api key ke bank/i });

    fireEvent.change(within(dialog).getByLabelText(/nama \/ alias key/i), {
      target: { value: 'Akun Utama' },
    });
    fireEvent.change(within(dialog).getByLabelText(/gemini api key/i), {
      target: { value: KEY_1 },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /^simpan key$/i }));

    expect(await screen.findByText('Akun Utama')).toBeInTheDocument();
    expect(screen.getByText('1/1 Siap')).toBeInTheDocument();

    // 2. Bulk import with 1 duplicate (KEY_1) and 2 new keys (KEY_2, KEY_3)
    fireEvent.click(screen.getByRole('button', { name: /impor massal/i }));
    const bulkDialog = screen.getByRole('dialog', { name: /tambah api key ke bank/i });
    const bulkTextarea = within(bulkDialog).getByLabelText(/tempel daftar api key/i);
    fireEvent.change(bulkTextarea, {
      target: {
        value: `DUPLIKAT=${KEY_1}\nCadangan 1: ${KEY_2}\nGEMINI_BACKUP_2=${KEY_3}`,
      },
    });

    expect(within(bulkDialog).getByText(/2 valid/i)).toBeInTheDocument();
    expect(within(bulkDialog).getByText(/1 duplikat/i)).toBeInTheDocument();

    // Uncheck auto-test so we don't trigger real fetch
    fireEvent.click(within(bulkDialog).getByRole('checkbox', { name: /langsung uji koneksi/i }));
    fireEvent.click(within(bulkDialog).getByRole('button', { name: /impor 2 key valid/i }));

    expect(await screen.findByText('Cadangan 1')).toBeInTheDocument();
    expect(screen.getByText('GEMINI BACKUP 2')).toBeInTheDocument();
    expect(screen.getByText('3/3 Siap')).toBeInTheDocument();

    // 3. Delete with Undo
    fireEvent.click(screen.getByRole('button', { name: /hapus key cadangan 1/i }));
    expect(screen.getByText('2/2 Siap')).toBeInTheDocument();
    expect(screen.getByText(/telah dihapus/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /urungkan/i }));
    expect(await screen.findByText('3/3 Siap')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Cadangan 1' })).toBeInTheDocument();

    // 4. Switch to Optimasi tab & change strategy to Round-Robin
    fireEvent.click(screen.getByRole('radio', { name: /^optimasi$/i }));
    expect(screen.getByText(/simulasi urutan pemilihan key/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /round-robin merata/i }));
    expect(screen.getByText('Round-Robin')).toBeInTheDocument();

    // 5. Switch to Log & Analitik tab
    fireEvent.click(screen.getByRole('radio', { name: /log & analitik/i }));
    expect(screen.getByText(/distribusi beban & keandalan per key/i)).toBeInTheDocument();
  });

  it('encrypts, locks, rejects wrong passphrase, and unlocks the AES-256-GCM vault cleanly', async () => {
    render(<ApiKeyBankHarness />);

    // Add a key first
    fireEvent.click(screen.getByRole('button', { name: /tambah key pertama/i }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/nama \/ alias key/i), {
      target: { value: 'Key Brankas' },
    });
    fireEvent.change(within(dialog).getByLabelText(/gemini api key/i), {
      target: { value: KEY_1 },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /^simpan key$/i }));
    expect(await screen.findByText('Key Brankas')).toBeInTheDocument();

    // Go to Keamanan & Backup tab and enable encryption
    fireEvent.click(screen.getByRole('radio', { name: /keamanan & backup/i }));
    fireEvent.click(screen.getByRole('button', { name: /aktifkan kunci brankas/i }));

    fireEvent.change(screen.getByLabelText(/passphrase baru/i), {
      target: { value: 'kunci-super-aman' },
    });
    fireEvent.change(screen.getByLabelText(/konfirmasi passphrase/i), {
      target: { value: 'kunci-super-aman' },
    });
    fireEvent.click(screen.getByRole('button', { name: /enkripsi sekarang/i }));

    await waitFor(() => {
      expect(screen.getByText(/terenkripsi aes-256-gcm/i)).toBeInTheDocument();
    });

    // Lock vault
    fireEvent.click(screen.getByRole('button', { name: /kunci sekarang/i }));
    expect(await screen.findByText(/brankas api key terkunci/i)).toBeInTheDocument();

    // Try wrong passphrase
    fireEvent.change(screen.getByLabelText(/master passphrase brankas/i), {
      target: { value: 'salah-pass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /buka kunci brankas/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/passphrase salah/i);

    // Unlock with right passphrase
    fireEvent.change(screen.getByLabelText(/master passphrase brankas/i), {
      target: { value: 'kunci-super-aman' },
    });
    fireEvent.click(screen.getByRole('button', { name: /buka kunci brankas/i }));

    await waitFor(() => {
      expect(screen.queryByText(/brankas api key terkunci/i)).not.toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('radio', { name: /daftar key/i }));
    expect(await screen.findByText('Key Brankas')).toBeInTheDocument();
  });

  it('integrates Bank API Key button in AppHeader, summary pod in ApiSettingsCard, and shortcut in AiErrorModal', () => {
    const onOpenApiBank = vi.fn();
    const summary: ApiKeyBankSummary = {
      vaultStatus: 'unlocked_plain',
      isEncrypted: false,
      persistToBrowser: true,
      totalKeys: 3,
      enabledKeys: 3,
      readyKeys: 2,
      cooldownKeys: 1,
      invalidKeys: 0,
      strategy: 'adaptive',
      autoFailover: true,
      hasUsableKey: true,
      nextCandidateLabel: 'Key Utama',
      nextCandidateMasked: 'AIzaSy••••1111',
      totalRequests: 12,
      overallSuccessRate: 92,
      averageLatencyMs: 480,
      statusTone: 'ready',
    };

    render(
      <>
        <AppHeader
          step="config"
          theme="light"
          onToggleTheme={vi.fn()}
          apiBankSummary={summary}
          onOpenApiBank={onOpenApiBank}
        />
        <ApiSettingsCard
          apiKey=""
          onApiKeyChange={vi.fn()}
          apiBankSummary={summary}
          onOpenApiBank={onOpenApiBank}
          model="gemini-helium"
          onModelChange={vi.fn()}
          effort="medium"
          onEffortChange={vi.fn()}
        />
        <AiErrorModal
          error={{ context: 'generate', message: 'Batas kuota API tercapai (HTTP 429).' }}
          onRetry={vi.fn()}
          onBack={vi.fn()}
          onOpenApiBank={onOpenApiBank}
        />
      </>
    );

    const headerBankBtn = screen.getByRole('button', {
      name: /buka bank api key \(2 dari 3 key siap\)/i,
    });
    fireEvent.click(headerBankBtn);
    expect(onOpenApiBank).toHaveBeenCalledTimes(1);

    expect(screen.getByText('2/3 Key Siap')).toBeInTheDocument();

    const modalBankBtn = screen.getByRole('button', { name: /buka bank api key$/i });
    fireEvent.click(modalBankBtn);
    expect(onOpenApiBank).toHaveBeenCalledTimes(2);
  });
});
