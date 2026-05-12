import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Mail, Save, Loader2, Sparkles, Eye, ChevronRight, RotateCcw, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ── Template definitions ──────────────────────────────────────────────────────

interface TemplateDefinition {
  id: string;
  label: string;
  emoji: string;
  description: string;
  variables: string[];
  defaultSubject: string;
  defaultBody: string;
}

const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'task-approved',
    label: 'Task Approved',
    emoji: '✅',
    description: 'Sent to a child when a parent approves their task submission.',
    variables: ['childName', 'taskTitle', 'pointsEarned'],
    defaultSubject: '✅ Well done! "{{taskTitle}}" approved',
    defaultBody: `<h2 style="color:#1f2937">✅ Task approved, {{childName}}!</h2>
<p><strong>"{{taskTitle}}"</strong> has been reviewed and approved.</p>
<div style="background:#f0fdf4;border-left:4px solid #22c55e;padding:16px;border-radius:4px;margin:16px 0">
  <p style="margin:0;font-size:20px;font-weight:700;color:#065f46">+{{pointsEarned}} points</p>
  <p style="margin:4px 0 0;color:#374151">Added to your wallet</p>
</div>
<p>Keep up the great work!</p>`,
  },
  {
    id: 'task-needs-retry',
    label: 'Task Needs Retry',
    emoji: '💪',
    description: 'Sent to a child when their task submission is sent back for another attempt.',
    variables: ['childName', 'taskTitle'],
    defaultSubject: '💪 Almost there — "{{taskTitle}}"',
    defaultBody: `<h2 style="color:#1f2937">💪 Almost there, {{childName}}!</h2>
<p><strong>"{{taskTitle}}"</strong> needs a little more work before it can be approved.</p>
<div style="background:#fffbeb;border-left:4px solid #f59e0b;padding:16px;border-radius:4px;margin:16px 0">
  <p style="margin:0;font-weight:600;color:#92400e">Check the feedback and give it another go. You've got this!</p>
</div>`,
  },
  {
    id: 'payment-confirmation',
    label: 'Payment Confirmed',
    emoji: '💰',
    description: 'Sent to a child when a parent marks a cash-out or reward as paid.',
    variables: ['childName', 'parentName', 'amount', 'currencySymbol', 'date', 'paymentMethod', 'reference'],
    defaultSubject: '💰 Payment confirmed, {{childName}}!',
    defaultBody: `<h2 style="color:#1f2937">Great news, {{childName}}! 🎉</h2>
<p>{{parentName}} has confirmed your payment of <strong>{{currencySymbol}}{{amount}}</strong>.</p>
<p>Your dedication made this happen. Keep it up!</p>
<div style="background:#f0fdf4;border-left:4px solid #22c55e;padding:16px;border-radius:4px;margin:16px 0">
  <p style="margin:0"><strong>Amount:</strong> {{currencySymbol}}{{amount}}</p>
  <p style="margin:4px 0 0"><strong>Method:</strong> {{paymentMethod}}</p>
  <p style="margin:4px 0 0"><strong>Reference:</strong> {{reference}}</p>
  <p style="margin:4px 0 0"><strong>Date:</strong> {{date}}</p>
</div>`,
  },
  {
    id: 'welcome',
    label: 'Welcome',
    emoji: '🏠',
    description: 'Sent to new users when they join or create a household.',
    variables: ['familyName', 'childName', 'parentName', 'appUrl'],
    defaultSubject: '🏠 Welcome to HomeManager, {{familyName}}!',
    defaultBody: `<h2 style="color:#1f2937">Welcome to HomeManager! 🏠</h2>
<p>The <strong>{{familyName}}</strong> household is all set up.</p>
<p>Start by creating your first task — set a reward, a KPI, and let your team get to work!</p>
<p><a href="{{appUrl}}" style="background:#4F46E5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;margin-top:16px">Open HomeManager →</a></p>`,
  },
  {
    id: 'cashout-request',
    label: 'Cash-out Request',
    emoji: '💸',
    description: 'Sent to a parent when a child requests a cash-out.',
    variables: ['parentName', 'childName', 'amount', 'currencySymbol', 'appUrl'],
    defaultSubject: '💸 {{childName}} requested {{currencySymbol}}{{amount}} cash-out',
    defaultBody: `<h2 style="color:#1f2937">💸 Cash-out requested</h2>
<p><strong>{{childName}}</strong> has requested a cash-out of <strong>{{currencySymbol}}{{amount}}</strong>.</p>
<div style="background:#eff6ff;border-left:4px solid #3b82f6;padding:16px;border-radius:4px;margin:16px 0">
  <p style="margin:0;font-size:20px;font-weight:700;color:#1e3a8a">{{currencySymbol}}{{amount}}</p>
  <p style="margin:4px 0 0">Awaiting your payment</p>
</div>
<p><a href="{{appUrl}}" style="background:#4F46E5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;margin-top:16px">Review in HomeManager →</a></p>`,
  },
  {
    id: 'parent-invite',
    label: 'Parent Invite',
    emoji: '🚀',
    description: 'Sent to a parent when a child invites them to join the household.',
    variables: ['childName', 'householdName', 'householdCode', 'appUrl'],
    defaultSubject: '🚀 {{childName}} wants you to join HomeManager!',
    defaultBody: `<h2 style="color:#1f2937">🚀 {{childName}} is calling you out!</h2>
<p>Your child <strong>{{childName}}</strong> has been working hard on <strong>HomeManager</strong> and wants you to join the team!</p>
<div style="background:#fefce8;border:1px solid #fef08a;border-radius:12px;padding:24px;margin:24px 0;text-align:center">
  <p style="text-transform:uppercase;font-size:10px;font-weight:900;color:#854d0e;letter-spacing:0.1em;margin-bottom:8px">Your Household Code</p>
  <p style="font-size:32px;font-weight:900;color:#1e3a8a;font-family:monospace;margin:0;letter-spacing:0.2em">{{householdCode}}</p>
</div>
<p><a href="{{appUrl}}" style="background:#4F46E5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;margin-top:16px">Join {{householdName}} →</a></p>`,
  },
];

// Sample preview data for each template
const PREVIEW_VARS: Record<string, Record<string, string>> = {
  'task-approved':        { childName: 'Jamie', taskTitle: 'Wash the dishes', pointsEarned: '50' },
  'task-needs-retry':     { childName: 'Jamie', taskTitle: 'Clean the bathroom' },
  'payment-confirmation': { childName: 'Jamie', parentName: 'Mom', amount: '150', currencySymbol: 'R', date: '12 May 2026', paymentMethod: 'EFT', reference: 'HM-0042' },
  'welcome':              { familyName: 'The Smiths', childName: 'Jamie', parentName: 'Mom', appUrl: 'https://homemanager.app' },
  'cashout-request':      { parentName: 'Mom', childName: 'Jamie', amount: '200', currencySymbol: 'R', appUrl: 'https://homemanager.app' },
  'parent-invite':        { childName: 'Jamie', householdName: 'The Smiths', householdCode: 'SMITH7', appUrl: 'https://homemanager.app' },
};

function fillPreview(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] || `{{${key}}}`);
}

function wrapPreview(body: string): string {
  return `<div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;color:#1f2937">
    <div style="background:#4F46E5;padding:24px;text-align:center;border-radius:12px 12px 0 0">
      <h1 style="color:#fff;margin:0;font-size:20px">🏠 HomeManager</h1>
    </div>
    <div style="background:#fff;padding:32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px">
      ${body}
      <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;text-align:center;font-size:12px;color:#9ca3af">
        Sent by HomeManager · Empowering family teamwork
      </div>
    </div>
  </div>`;
}

// ── Component ─────────────────────────────────────────────────────────────────

interface TemplateState {
  subject: string;
  bodyHtml: string;
  customised: boolean;
}

export default function EmailSettings() {
  const [loadingAll, setLoadingAll] = useState(true);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(TEMPLATES[0].id);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  // Template editor state — keyed by templateId
  const [templates, setTemplates] = useState<Record<string, TemplateState>>(() =>
    Object.fromEntries(TEMPLATES.map(t => [t.id, { subject: t.defaultSubject, bodyHtml: t.defaultBody, customised: false }]))
  );

  // Sustainability settings
  const [sustainability, setSustainability] = useState({
    showMessage: true,
    message: 'HomeManager is built with love by an independent developer. If you find it valuable, consider supporting the journey!',
    donationDetails: 'Donate via BuyMeACoffee or PayPal',
  });
  const [savingSust, setSavingSust] = useState(false);
  const [savedSust, setSavedSust] = useState(false);

  // Load everything from Firestore
  useEffect(() => {
    async function load() {
      try {
        // Load sustainability
        const sustSnap = await getDoc(doc(db, 'settings', 'email'));
        if (sustSnap.exists()) {
          setSustainability(prev => ({ ...prev, ...(sustSnap.data().sustainability || {}) }));
        }

        // Load each template
        const updates: Record<string, TemplateState> = {};
        await Promise.all(
          TEMPLATES.map(async (tmpl) => {
            const snap = await getDoc(doc(db, 'emailTemplates', tmpl.id));
            if (snap.exists()) {
              updates[tmpl.id] = {
                subject: snap.data().subject || tmpl.defaultSubject,
                bodyHtml: snap.data().bodyHtml || tmpl.defaultBody,
                customised: true,
              };
            }
          })
        );
        setTemplates(prev => ({ ...prev, ...updates }));
      } catch (err) {
        console.error('Error loading email settings:', err);
      } finally {
        setLoadingAll(false);
      }
    }
    load();
  }, []);

  const activeTemplate = TEMPLATES.find(t => t.id === activeTemplateId)!;
  const activeState = templates[activeTemplateId];

  function updateActive(field: 'subject' | 'bodyHtml', value: string) {
    setTemplates(prev => ({ ...prev, [activeTemplateId]: { ...prev[activeTemplateId], [field]: value, customised: true } }));
  }

  function resetToDefault() {
    setTemplates(prev => ({
      ...prev,
      [activeTemplateId]: { subject: activeTemplate.defaultSubject, bodyHtml: activeTemplate.defaultBody, customised: false },
    }));
  }

  async function saveTemplate() {
    setSaving(true);
    try {
      await setDoc(doc(db, 'emailTemplates', activeTemplateId), {
        subject: activeState.subject,
        bodyHtml: activeState.bodyHtml,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setTemplates(prev => ({ ...prev, [activeTemplateId]: { ...prev[activeTemplateId], customised: true } }));
      setSavedId(activeTemplateId);
      setTimeout(() => setSavedId(null), 3000);
    } catch (err) {
      console.error('Error saving template:', err);
    } finally {
      setSaving(false);
    }
  }

  async function saveSustainability() {
    setSavingSust(true);
    try {
      await setDoc(doc(db, 'settings', 'email'), { sustainability, updatedAt: serverTimestamp() }, { merge: true });
      setSavedSust(true);
      setTimeout(() => setSavedSust(false), 3000);
    } catch (err) {
      console.error('Error saving sustainability:', err);
    } finally {
      setSavingSust(false);
    }
  }

  const previewVars = PREVIEW_VARS[activeTemplateId] || {};
  const previewHtml = wrapPreview(fillPreview(activeState.bodyHtml, previewVars));

  if (loadingAll) return (
    <div className="flex items-center justify-center p-20">
      <Loader2 className="animate-spin text-indigo-600" size={36} />
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">

      {/* ── Email Templates ── */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Mail className="text-indigo-600" size={22} />
          <h3 className="text-2xl font-black text-slate-900">Email Templates</h3>
        </div>
        <p className="text-slate-500 font-medium text-sm mb-8">
          Customise the subject and body of every system email. Use <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-xs">{'{{variableName}}'}</code> placeholders — they're filled in automatically at send time.
        </p>

        <div className="grid lg:grid-cols-[260px_1fr] gap-6 items-start">

          {/* Template List */}
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
            {TEMPLATES.map((tmpl) => {
              const isActive = tmpl.id === activeTemplateId;
              const isCustomised = templates[tmpl.id]?.customised;
              return (
                <button
                  key={tmpl.id}
                  onClick={() => { setActiveTemplateId(tmpl.id); setShowPreview(false); }}
                  className={`w-full text-left px-5 py-4 flex items-center justify-between gap-3 transition-all border-b border-slate-50 last:border-0 ${isActive ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl shrink-0">{tmpl.emoji}</span>
                    <div className="min-w-0">
                      <p className={`font-black text-sm truncate ${isActive ? 'text-indigo-700' : 'text-slate-800'}`}>{tmpl.label}</p>
                      {isCustomised && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600">Customised</span>
                      )}
                    </div>
                  </div>
                  <ChevronRight size={14} className={`shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-300'}`} />
                </button>
              );
            })}
          </div>

          {/* Editor Panel */}
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="text-xl font-black text-slate-900">{activeTemplate.emoji} {activeTemplate.label}</h4>
                <p className="text-slate-500 text-sm font-medium mt-1">{activeTemplate.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setShowPreview(p => !p)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${showPreview ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                >
                  <Eye size={14} /> Preview
                </button>
                <button
                  onClick={resetToDefault}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all"
                  title="Reset to default"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>

            {/* Variables chip list */}
            <div className="flex flex-wrap gap-2">
              {activeTemplate.variables.map(v => (
                <span key={v} className="font-mono text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-lg font-bold">
                  {`{{${v}}}`}
                </span>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {showPreview ? (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner"
                >
                  <div className="bg-slate-100 px-4 py-2 flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest ml-2">Email Preview · Sample Data</span>
                  </div>
                  <div className="bg-slate-50 p-4 max-h-[500px] overflow-y-auto">
                    <div className="text-[11px] text-slate-400 font-bold mb-3 uppercase tracking-widest">
                      Subject: {fillPreview(activeState.subject, previewVars)}
                    </div>
                    <iframe
                      srcDoc={previewHtml}
                      className="w-full rounded-xl border border-slate-200 bg-white"
                      style={{ height: 480, border: 'none' }}
                      sandbox="allow-same-origin"
                      title="Email preview"
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="editor"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {/* Subject */}
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1">Subject Line</label>
                    <input
                      type="text"
                      value={activeState.subject}
                      onChange={e => updateActive('subject', e.target.value)}
                      className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-sm text-slate-800"
                    />
                  </div>

                  {/* Body */}
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1">Body HTML</label>
                    <textarea
                      value={activeState.bodyHtml}
                      onChange={e => updateActive('bodyHtml', e.target.value)}
                      rows={14}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-xs text-slate-700 resize-y leading-relaxed"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Save button */}
            <div className="flex items-center gap-4 pt-2">
              <button
                onClick={saveTemplate}
                disabled={saving}
                className="bg-indigo-600 text-white font-black px-8 py-4 rounded-2xl flex items-center gap-2.5 hover:bg-slate-900 active:scale-95 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 text-sm"
              >
                {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                Save Template
              </button>
              {savedId === activeTemplateId && (
                <motion.p
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-emerald-600 font-bold flex items-center gap-1.5 text-sm"
                >
                  <Check size={16} /> Saved!
                </motion.p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-slate-100" />

      {/* ── Sustainability Message ── */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="text-amber-500" size={22} />
          <h3 className="text-2xl font-black text-slate-900">Sustainability Footer</h3>
        </div>
        <p className="text-slate-500 font-medium text-sm mb-8">
          Appended to the bottom of every system email. Toggle it on or off and customise the wording.
        </p>

        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 space-y-6">
          <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <p className="font-black text-slate-900 text-sm">Include sustainability message</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Added to the bottom of every email</p>
            </div>
            <button
              onClick={() => setSustainability(s => ({ ...s, showMessage: !s.showMessage }))}
              className={`w-12 h-6 rounded-full transition-all relative shrink-0 ${sustainability.showMessage ? 'bg-indigo-600' : 'bg-slate-300'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow ${sustainability.showMessage ? 'left-7' : 'left-1'}`} />
            </button>
          </div>

          {sustainability.showMessage && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1">Message</label>
                <textarea
                  value={sustainability.message}
                  onChange={e => setSustainability(s => ({ ...s, message: e.target.value }))}
                  rows={3}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-sm resize-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1">Donation / Support Details</label>
                <input
                  type="text"
                  value={sustainability.donationDetails}
                  onChange={e => setSustainability(s => ({ ...s, donationDetails: e.target.value }))}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-sm"
                  placeholder="BuyMeACoffee.com/yourpage"
                />
              </div>
            </motion.div>
          )}

          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={saveSustainability}
              disabled={savingSust}
              className="bg-indigo-600 text-white font-black px-8 py-4 rounded-2xl flex items-center gap-2.5 hover:bg-slate-900 active:scale-95 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 text-sm"
            >
              {savingSust ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              Save Footer Settings
            </button>
            {savedSust && (
              <motion.p
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-emerald-600 font-bold flex items-center gap-1.5 text-sm"
              >
                <Check size={16} /> Saved!
              </motion.p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
