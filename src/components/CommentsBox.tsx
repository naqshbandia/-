import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  ChevronDown,
  ChevronUp,
  User,
  ShieldCheck,
  Trash2,
  Loader2,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  COMMENT_TYPE_LABELS_UR,
  CommentTargetType,
  PublicCommentItem,
  deletePublicComment,
  formatCommentRelativeTimeUr,
  loadSavedCommentAuthorName,
  makeCommentTargetId,
  postPublicComment,
  subscribeAllRecentComments,
  subscribeCurrentAdminState,
  subscribeTargetComments,
} from '../utils/commentsService';
import { signInKhanqahAdmin } from '../utils/khanqahScheduleService';
import { AppLanguage, DEFAULT_LANGUAGE, getDir } from '../data/translations';

interface CommentsBoxProps {
  targetId: string;
  targetType: CommentTargetType;
  targetTitle: string;
  isDark?: boolean;
  lang?: AppLanguage;
  defaultExpanded?: boolean;
  compactHeaderLabel?: string;
  variant?: 'default' | 'panel-dark';
  onNotify?: (msg: string) => void;
}

export const CommentsBox: React.FC<CommentsBoxProps> = ({
  targetId,
  targetType,
  targetTitle,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  defaultExpanded = false,
  compactHeaderLabel,
  variant = 'default',
  onNotify,
}) => {
  const dir = getDir(lang);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [comments, setComments] = useState<PublicCommentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState(() => loadSavedCommentAuthorName());
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formNotice, setFormNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded, targetId]);

  useEffect(() => {
    return subscribeCurrentAdminState(setIsAdmin);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    setIsLoading(true);
    setLoadError(null);
    const unsub = subscribeTargetComments(
      targetId,
      (list) => {
        setComments(list);
        setIsLoading(false);
      },
      (msg) => {
        setLoadError(msg);
        setIsLoading(false);
      }
    );
    return unsub;
  }, [expanded, targetId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormNotice(null);
    setIsSubmitting(true);
    try {
      await postPublicComment({
        targetId,
        targetType,
        targetTitle,
        authorName,
        text: commentText,
      });
      setCommentText('');
      setFormNotice({
        ok: true,
        msg: 'ماشاءاللہ! آپ کا کمنٹ محفوظ ہو گیا، اب سب صارفین دیکھ سکتے ہیں ✓',
      });
      onNotify?.('آپ کا کمنٹ محفوظ ہو گیا ✓');
    } catch (err) {
      let msg = 'کمنٹ محفوظ کرنے میں مسئلہ پیش آیا، انٹرنیٹ چیک کر کے دوبارہ کوشش کریں';
      if (err instanceof Error && err.message && !err.message.startsWith('{')) {
        msg = err.message;
      }
      setFormNotice({ ok: false, msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!isAdmin || deletingId) return;
    setDeletingId(commentId);
    try {
      await deletePublicComment(commentId);
      onNotify?.('کمنٹ حذف کر دیا گیا');
    } catch {
      onNotify?.('کمنٹ حذف کرنے کی اجازت نہیں ملی');
    } finally {
      setDeletingId(null);
    }
  };

  const forceDarkBox = variant === 'panel-dark' || isDark;

  return (
    <div
      dir={dir}
      className={`rounded-2xl border overflow-hidden transition-colors ${
        variant === 'panel-dark'
          ? 'bg-black/25 border-[#d4af37]/45 text-emerald-50'
          : forceDarkBox
          ? 'bg-[#081b11] border-[#d4af37]/45 text-emerald-50'
          : 'bg-[#fdfaf2] border-[#d4af37]/60 text-[#11261b]'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={`relative w-full px-3 py-2 flex items-center justify-center gap-2 text-xs sm:text-[13px] font-extrabold cursor-pointer transition-colors ${
          variant === 'panel-dark'
            ? 'bg-white/[0.08] hover:bg-white/[0.14] text-[#fef08a]'
            : forceDarkBox
            ? 'bg-[#0c2618] hover:bg-[#113320] text-[#d4af37]'
            : 'bg-gradient-to-l from-[#eef6f0] to-[#faf4e4] hover:brightness-95 text-[#064326]'
        }`}
      >
        <span className="inline-flex items-center justify-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
          <span>{compactHeaderLabel || 'کمنٹ'}</span>
          {expanded && (
            <span className="px-1.5 py-0.5 rounded bg-[#d4af37]/20 border border-[#d4af37]/50 text-[10px] tabular-nums shrink-0">
              {comments.length}
            </span>
          )}
        </span>
        {expanded ? (
          <ChevronUp className="w-4 h-4 shrink-0 text-[#d4af37] absolute end-3" />
        ) : (
          <ChevronDown className="w-4 h-4 shrink-0 text-[#d4af37] absolute end-3" />
        )}
      </button>

      {expanded && (
        <div className="p-3 space-y-3 border-t border-[#d4af37]/25">
          {/* Comment Composer */}
          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
              <div className="sm:col-span-4 relative">
                <User className="w-3.5 h-3.5 text-[#d4af37] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="text"
                  maxLength={50}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="آپ کا نام (مثلاً: محمد احمد)"
                  className={`w-full ps-8 pe-2.5 py-1.5 rounded-xl border text-xs outline-none transition-colors ${
                    forceDarkBox
                      ? 'bg-[#05140c] border-[#d4af37]/35 text-emerald-50 placeholder-emerald-200/45 focus:border-[#d4af37]'
                      : 'bg-white border-emerald-900/20 text-[#11261b] placeholder-slate-400 focus:border-[#064326]'
                  }`}
                />
              </div>

              <div className="sm:col-span-8 flex gap-1.5">
                <textarea
                  rows={1}
                  maxLength={600}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="اپنی رائے، تاثرات یا دعا یہاں لکھیں..."
                  className={`flex-1 px-3 py-1.5 rounded-xl border text-xs outline-none resize-y min-h-[36px] max-h-28 transition-colors ${
                    forceDarkBox
                      ? 'bg-[#05140c] border-[#d4af37]/35 text-emerald-50 placeholder-emerald-200/45 focus:border-[#d4af37]'
                      : 'bg-white border-emerald-900/20 text-[#11261b] placeholder-slate-400 focus:border-[#064326]'
                  }`}
                />
                <button
                  type="submit"
                  disabled={isSubmitting || commentText.trim().length < 2}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#064326] to-[#0a6338] hover:brightness-110 disabled:opacity-50 text-white border border-[#d4af37] text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#d4af37]" />
                  ) : (
                    <Send className="w-3.5 h-3.5 text-[#d4af37]" />
                  )}
                  <span>بھیجیں</span>
                </button>
              </div>
            </div>

            {formNotice && (
              <div
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                  formNotice.ok
                    ? 'bg-emerald-500/15 border border-emerald-400/50 text-[#00ff99]'
                    : 'bg-rose-500/15 border border-rose-400/50 text-rose-300'
                }`}
              >
                {formNotice.ok && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                <span>{formNotice.msg}</span>
              </div>
            )}
          </form>

          {/* Comments Feed */}
          {isLoading ? (
            <div className="py-4 flex items-center justify-center gap-2 text-xs opacity-75">
              <Loader2 className="w-4 h-4 animate-spin text-[#d4af37]" />
              <span>کمنٹس لوڈ ہو رہے ہیں...</span>
            </div>
          ) : loadError ? (
            <div className="py-3 text-center text-[11px] text-rose-300">{loadError}</div>
          ) : comments.length === 0 ? (
            <div className="py-3 text-center text-[11px] opacity-75">
              ابھی تک اس حصے پر کوئی کمنٹ نہیں — پہلا خوبصورت کمنٹ آپ تحریر کریں!
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pe-1">
              {comments.map((item) => (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xl border space-y-1 ${
                    item.isAdminReply
                      ? forceDarkBox
                        ? 'bg-[#172816] border-[#d4af37]'
                        : 'bg-amber-50 border-[#d4af37]'
                      : forceDarkBox
                      ? 'bg-white/[0.04] border-[#d4af37]/25'
                      : 'bg-white border-emerald-900/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-extrabold text-[#d4af37] truncate">
                        {item.authorName}
                      </span>
                      {item.isAdminReply && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#064326] text-[#00ff99] border border-[#d4af37]/60 text-[9px] font-bold shrink-0">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          <span>خانقاہ انتظامیہ</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[9.5px] opacity-65 tabular-nums">
                        {formatCommentRelativeTimeUr(item.createdAtMs)}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="p-1 rounded-md text-rose-400 hover:bg-rose-500/20 cursor-pointer disabled:opacity-50"
                          title="کمنٹ حذف کریں"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed whitespace-pre-wrap break-words opacity-95">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface CommentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetId: string;
  targetType: CommentTargetType;
  targetTitle: string;
  isDark?: boolean;
  lang?: AppLanguage;
  onNotify?: (msg: string) => void;
}

export const CommentsModal: React.FC<CommentsModalProps> = ({
  isOpen,
  onClose,
  targetId,
  targetType,
  targetTitle,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  onNotify,
}) => {
  const dir = getDir(lang);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('kdf-back-intercept', handleBack);
    return () => window.removeEventListener('kdf-back-intercept', handleBack);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3"
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl border-2 border-[#d4af37] overflow-hidden shadow-2xl ${
          isDark ? 'bg-[#091d12] text-emerald-50' : 'bg-white text-[#11261b]'
        }`}
      >
        <div className="bg-gradient-to-l from-[#004d00] via-[#064326] to-[#004d00] text-white px-4 py-3 border-b-2 border-[#d4af37] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="w-4 h-4 text-[#d4af37] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold truncate">{targetTitle}</div>
              <div className="text-[10px] text-[#fef08a]/85">
                {COMMENT_TYPE_LABELS_UR[targetType]} — عوامی کمنٹس باکس
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بند کریں"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 overflow-y-auto">
          <CommentsBox
            targetId={targetId}
            targetType={targetType}
            targetTitle={targetTitle}
            isDark={isDark}
            lang={lang}
            defaultExpanded
            compactHeaderLabel="تمام صارفین کے کمنٹس اور آپ کی رائے"
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
};

interface AllCommentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
  onNotify?: (msg: string) => void;
}

export const AllCommentsModal: React.FC<AllCommentsModalProps> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  onNotify,
}) => {
  const dir = getDir(lang);
  const [items, setItems] = useState<PublicCommentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | CommentTargetType>('all');
  const [isAdmin, setIsAdmin] = useState(false);
  const [authorName, setAuthorName] = useState(() => loadSavedCommentAuthorName());
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return subscribeCurrentAdminState(setIsAdmin);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(true);
    setErrorMsg(null);
    const unsub = subscribeAllRecentComments(
      (list) => {
        setItems(list);
        setIsLoading(false);
      },
      (msg) => {
        setErrorMsg(msg);
        setIsLoading(false);
      }
    );
    const handleBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('kdf-back-intercept', handleBack);
    return () => {
      unsub();
      window.removeEventListener('kdf-back-intercept', handleBack);
    };
  }, [isOpen, onClose]);

  const filteredItems = useMemo(() => {
    if (filterType === 'all') return items;
    return items.filter((item) => item.targetType === filterType);
  }, [items, filterType]);

  if (!isOpen) return null;

  const handleQuickGeneralComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await postPublicComment({
        targetId: makeCommentTargetId('general', 'khanqah_app_general'),
        targetType: 'general',
        targetTitle: 'خانقاہ دارالفلاح ایپ — عمومی آراء',
        authorName,
        text,
      });
      setText('');
      onNotify?.('ماشاءاللہ! آپ کا کمنٹ محفوظ ہو گیا ✓');
    } catch (err) {
      const msg =
        err instanceof Error && err.message && !err.message.startsWith('{')
          ? err.message
          : 'کمنٹ محفوظ کرنے میں مسئلہ پیش آیا';
      onNotify?.(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSignIn = async () => {
    try {
      const res = await signInKhanqahAdmin();
      if (res.isAdmin) {
        onNotify?.('خانقاہ منتظم تصدیق مکمل ہو گئی ✓');
      } else {
        onNotify?.('صرف مجاز خانقاہ منتظم اکاؤنٹ سے لاگ ان ہو سکتا ہے۔');
      }
    } catch {
      onNotify?.('لاگ ان مکمل نہیں ہو سکا');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 backdrop-blur-xs p-2.5 sm:p-4"
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl border-2 border-[#d4af37] overflow-hidden shadow-2xl ${
          isDark ? 'bg-[#091d12] text-emerald-50' : 'bg-white text-[#11261b]'
        }`}
      >
        <div className="bg-gradient-to-l from-[#004d00] via-[#064326] to-[#004d00] text-white px-4 py-3 border-b-2 border-[#d4af37] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="w-5 h-5 text-[#d4af37] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                تمام صارفین کے تازہ کمنٹس اور آراء
              </h3>
              <p className="text-[10.5px] text-[#fef08a]/85">
                ہر آڈیو فولڈر، کتاب، اشتہار، اوقاتِ نماز اور آٹو سائلنٹ پر کیے گئے محفوظ کمنٹس
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بند کریں"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 space-y-3 overflow-y-auto flex-1">
          {/* Quick General Feedback Box */}
          <form
            onSubmit={handleQuickGeneralComment}
            className={`p-3 rounded-2xl border space-y-2 ${
              isDark ? 'bg-[#06150d] border-[#d4af37]/40' : 'bg-[#f8faf8] border-[#d4af37]/55'
            }`}
          >
            <div className="text-xs font-extrabold text-[#064326] dark:text-[#d4af37]">
              ایپ اور خانقاہ کے بارے میں اپنا نیا کمنٹ لکھیں:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
              <input
                type="text"
                maxLength={50}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="آپ کا نام"
                className={`sm:col-span-4 px-3 py-1.5 rounded-xl border text-xs outline-none ${
                  isDark
                    ? 'bg-[#0b2316] border-[#d4af37]/35 text-emerald-50'
                    : 'bg-white border-emerald-900/20 text-[#11261b]'
                }`}
              />
              <div className="sm:col-span-8 flex gap-1.5">
                <input
                  type="text"
                  maxLength={600}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="اپنی رائے یا دعا لکھیں..."
                  className={`flex-1 px-3 py-1.5 rounded-xl border text-xs outline-none ${
                    isDark
                      ? 'bg-[#0b2316] border-[#d4af37]/35 text-emerald-50'
                      : 'bg-white border-emerald-900/20 text-[#11261b]'
                  }`}
                />
                <button
                  type="submit"
                  disabled={submitting || text.trim().length < 2}
                  className="px-3 py-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] disabled:opacity-50 text-white border border-[#d4af37] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5 text-[#d4af37]" />
                  )}
                  <span>بھیجیں</span>
                </button>
              </div>
            </div>
          </form>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'سب کمنٹس'],
                ['audio_folder', 'آڈیو فولڈرز'],
                ['audio_item', 'بیانات'],
                ['book', 'کتب'],
                ['poster', 'اشتہارات'],
                ['prayer_timings', 'اوقاتِ نماز'],
                ['auto_silent', 'آٹو سائلنٹ'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterType(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 border cursor-pointer transition-colors ${
                  filterType === key
                    ? 'bg-[#064326] text-[#fef08a] border-[#d4af37]'
                    : isDark
                    ? 'bg-white/5 text-emerald-100 border-[#d4af37]/25'
                    : 'bg-[#f8faf8] text-[#064326] border-emerald-900/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* All Comments List */}
          {isLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs opacity-75">
              <Loader2 className="w-5 h-5 animate-spin text-[#d4af37]" />
              <span>تازہ کمنٹس لوڈ ہو رہے ہیں...</span>
            </div>
          ) : errorMsg ? (
            <div className="py-6 text-center text-xs text-rose-400">{errorMsg}</div>
          ) : filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs opacity-70">
              اس زمرے میں ابھی کوئی کمنٹ موجود نہیں۔
            </div>
          ) : (
            <div className="space-y-2">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-2xl border space-y-1.5 ${
                    item.isAdminReply
                      ? isDark
                        ? 'bg-[#172816] border-[#d4af37]'
                        : 'bg-amber-50 border-[#d4af37]'
                      : isDark
                      ? 'bg-[#0d2417] border-[#d4af37]/30'
                      : 'bg-[#fdfaf2] border-emerald-900/15'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-extrabold text-[#064326] dark:text-[#d4af37]">
                        {item.authorName}
                      </span>
                      {item.isAdminReply && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#064326] text-[#00ff99] border border-[#d4af37]/60 text-[9px] font-bold">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          <span>خانقاہ انتظامیہ</span>
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-[#d4af37]/15 border border-[#d4af37]/40 text-[9.5px] font-bold text-[#8c6514] dark:text-[#fef08a] truncate max-w-[180px]">
                        {COMMENT_TYPE_LABELS_UR[item.targetType]}: {item.targetTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] opacity-65 tabular-nums">
                        {formatCommentRelativeTimeUr(item.createdAtMs)}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => deletePublicComment(item.id)}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="کمنٹ حذف کریں"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed whitespace-pre-wrap break-words">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          className={`px-4 py-2 border-t border-[#d4af37]/30 flex items-center justify-between gap-2 text-[10.5px] shrink-0 ${
            isDark ? 'bg-[#06150d]' : 'bg-[#f4f7f6]'
          }`}
        >
          {isAdmin ? (
            <span className="inline-flex items-center gap-1 text-[#00ff99] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>منتظم موڈ فعال (آپ کمنٹ حذف یا سرکاری جواب دے سکتے ہیں)</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleAdminSignIn}
              className="opacity-70 hover:opacity-100 underline cursor-pointer"
            >
              انتظامیہ لاگ ان (کمنٹ کنٹرول)
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1 rounded-lg bg-[#064326] text-white font-bold border border-[#d4af37]/60 cursor-pointer"
          >
            بند کریں
          </button>
        </div>
      </div>
    </div>
  );
};
