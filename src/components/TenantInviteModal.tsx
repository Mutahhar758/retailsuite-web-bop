import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Copy,
  Check,
  Mail,
  Share2,
  Key,
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from 'lucide-react';
import api, { getApiErrorMessage } from '@/lib/axios';

export interface TenantInviteData {
  id: string;
  identifier: string;
  name: string;
  adminEmail: string | null;
  licenseKey?: string | null;
}

interface TenantInviteModalProps {
  tenant: TenantInviteData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DEFAULT_DESKTOP_SETUP_URL = 'http://retailsuite-desktop.bizgripsolutions.com/setup.exe';
const DEFAULT_ANDROID_APP_URL =
  'https://drive.google.com/file/d/1R9YrB8ijLX3Cz_aOuQS7XDTDOK-7kW5-/view?usp=sharing';
const DEFAULT_WEB_URL = 'https://retailsuite.bizgripsolutions.com/';
const DEFAULT_PASSWORD = 'Hallo123$';

const TenantInviteModalBody: React.FC<{ tenant: TenantInviteData }> = ({ tenant }) => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [recipientEmail, setRecipientEmail] = useState(tenant.adminEmail || '');
  const [customMessage, setCustomMessage] = useState('');
  const [desktopUrl, setDesktopUrl] = useState(DEFAULT_DESKTOP_SETUP_URL);
  const [androidUrl, setAndroidUrl] = useState(DEFAULT_ANDROID_APP_URL);
  const [webUrl, setWebUrl] = useState(DEFAULT_WEB_URL);
  const [showLinksEditor, setShowLinksEditor] = useState(false);

  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const handleCopy = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    setTimeout(() => setCopiedSection(null), 2200);
  };

  const fullMessage = [
    `Welcome to RetailSuite!`,
    ``,
    `Your account for ${tenant.name} is now ready.`,
    customMessage.trim() ? `\nNote: ${customMessage.trim()}\n` : null,
    ``,
    `Account Details:`,
    `- Business: ${tenant.name}`,
    tenant.licenseKey ? `- License Key: ${tenant.licenseKey}` : null,
    `- Username: Admin`,
    `- Temporary Password: ${DEFAULT_PASSWORD}`,
    ``,
    `Download & Access:`,
    `- Windows Desktop App: ${desktopUrl}`,
    `- Android Mobile App: ${androidUrl}`,
    `- Web Portal: ${webUrl}`,
    ``,
    `Getting Started:`,
    `1. Install the RetailSuite Desktop app, Android app, or open the Web Portal.`,
    tenant.licenseKey
      ? `2. Enter your License Key when prompted: ${tenant.licenseKey}`
      : `2. Sign in using your username and temporary password.`,
    `3. Change your password after your first sign-in.`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const handleSendBackendEmail = async () => {
    if (!recipientEmail.trim()) {
      setSendError('Please enter a recipient email address.');
      return;
    }

    setIsSending(true);
    setSendSuccess(null);
    setSendError(null);

    try {
      await api.post(`/tenants/${tenant.id}/invite`, {
        recipientEmail: recipientEmail.trim(),
        desktopSetupUrl: desktopUrl.trim(),
        androidAppUrl: androidUrl.trim(),
        webAppUrl: webUrl.trim(),
        customMessage: customMessage.trim() || undefined,
      });

      setSendSuccess(`Welcome email sent to ${recipientEmail.trim()}.`);
    } catch (err: unknown) {
      setSendError(getApiErrorMessage(err, 'Could not send welcome email.'));
    } finally {
      setIsSending(false);
    }
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`Welcome to RetailSuite - Access Details for ${tenant.name}`);
    const body = encodeURIComponent(fullMessage);
    const emailTo = recipientEmail || tenant.adminEmail || '';
    window.open(`mailto:${emailTo}?subject=${subject}&body=${body}`, '_blank');
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(fullMessage);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-4 pt-1">
      {sendSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{sendSuccess}</span>
        </div>
      )}

      {sendError && (
        <div
          role="alert"
          className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg flex items-center gap-2.5 text-sm"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{sendError}</span>
        </div>
      )}

      {/* License Key Quick Copy */}
      <div className="rounded-lg border bg-muted/40 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-primary" />
            License Key &amp; First Login
          </span>
          <span className="text-xs text-muted-foreground">
            User: <strong className="text-foreground">Admin</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Input
            readOnly
            value={tenant.licenseKey || 'Not generated'}
            className="font-mono text-xs bg-background"
          />
          {tenant.licenseKey && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleCopy(tenant.licenseKey!, 'license-key')}
            >
              {copiedSection === 'license-key' ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Send Official Email */}
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-primary" />
          <h4 className="text-sm font-semibold text-foreground">Send Welcome Email</h4>
        </div>

        <div className="space-y-2.5">
          <div>
            <Label htmlFor="invite-email" className="text-xs text-muted-foreground">
              Recipient Email
            </Label>
            <Input
              id="invite-email"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="owner@retailbusiness.com"
              className="mt-1 bg-background"
            />
          </div>

          <div>
            <Label htmlFor="invite-note" className="text-xs text-muted-foreground">
              Personal Note (Optional)
            </Label>
            <Input
              id="invite-note"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="e.g. Call us anytime if you need help getting started."
              className="mt-1 bg-background"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            onClick={handleSendBackendEmail}
            disabled={isSending || !recipientEmail.trim()}
            className="w-full sm:w-auto"
          >
            {isSending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send Welcome Email
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Quick Share Options */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1 min-w-[140px]"
          onClick={() => handleCopy(fullMessage, 'full-message')}
        >
          {copiedSection === 'full-message' ? (
            <>
              <Check className="w-4 h-4 mr-2 text-emerald-600" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 mr-2" />
              Copy Message
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          className="flex-1 min-w-[130px] border-emerald-300 text-emerald-700 hover:bg-emerald-50"
          onClick={handleWhatsAppShare}
        >
          <MessageSquare className="w-4 h-4 mr-2" />
          WhatsApp
        </Button>

        <Button
          type="button"
          variant="outline"
          className="flex-1 min-w-[130px]"
          onClick={handleEmailShare}
        >
          <Mail className="w-4 h-4 mr-2" />
          Email App
        </Button>
      </div>

      {/* Optional Collapsible Download Links */}
      <div className="rounded-lg border">
        <button
          type="button"
          onClick={() => setShowLinksEditor((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <span>Customize app download links (optional)</span>
          {showLinksEditor ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {showLinksEditor && (
          <div className="border-t p-4 space-y-3 bg-muted/20">
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-xs">Desktop App Download Link</Label>
                <a
                  href={desktopUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-0.5"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <Input
                value={desktopUrl}
                onChange={(e) => setDesktopUrl(e.target.value)}
                className="text-xs bg-background"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-xs">Web Portal Link</Label>
                <a
                  href={webUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-0.5"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <Input
                value={webUrl}
                onChange={(e) => setWebUrl(e.target.value)}
                className="text-xs bg-background"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-xs">Android App Link</Label>
                <a
                  href={androidUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-0.5"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <Input
                value={androidUrl}
                onChange={(e) => setAndroidUrl(e.target.value)}
                className="text-xs bg-background"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const TenantInviteModal: React.FC<TenantInviteModalProps> = ({
  tenant,
  open,
  onOpenChange,
}) => {
  if (!tenant) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg">Invite {tenant.name}</DialogTitle>
              <DialogDescription>
                Send welcome instructions and license key via email or WhatsApp.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <TenantInviteModalBody key={`${tenant.id}-${open ? 'open' : 'closed'}`} tenant={tenant} />
      </DialogContent>
    </Dialog>
  );
};
