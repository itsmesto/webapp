/* Language preview: interface labels only. Business records are never translated. */
(() => {
  'use strict';
  const key = 'invoicey.language.preview';
  const labels = {
    dashboard: ['Overview', 'දළ විශ්ලේෂණය', 'கண்ணோட்டம்'],
    quotations: ['Quotations & proformas', 'මිල ගණන් සහ ප්‍රොෆෝමා', 'விலைப்புள்ளிகள் மற்றும் முன் விலைப்பட்டியல்கள்'],
    invoices: ['Invoices', 'ඉන්වොයිසි', 'விலைப்பட்டியல்கள்'],
    payments: ['Payments', 'ගෙවීම්', 'கொடுப்பனவுகள்'],
    projects: ['Projects', 'ව්‍යාපෘති', 'திட்டங்கள்'],
    'warranty-claims': ['Warranty claims', 'වගකීම් හිමිකම්', 'உத்தரவாதக் கோரிக்கைகள்'],
    'goods-received': ['Goods received', 'ලැබුණු භාණ්ඩ', 'பெறப்பட்ட பொருட்கள்'],
    inventory: ['Inventory', 'තොගය', 'சரக்குகள்'],
    properties: ['Resources', 'සම්පත්', 'வளங்கள்'],
    services: ['Services', 'සේවා', 'சேவைகள்'],
    purchases: ['Purchases', 'මිලදී ගැනීම්', 'கொள்முதல்கள்'],
    expenses: ['Expenses', 'වියදම්', 'செலவுகள்'],
    profits: ['Profit sharing', 'ලාභ බෙදාගැනීම', 'இலாபப் பகிர்வு'],
    reports: ['Reports', 'වාර්තා', 'அறிக்கைகள்'],
    customers: ['Customers', 'පාරිභෝගිකයින්', 'வாடிக்கையாளர்கள்'],
    suppliers: ['Suppliers', 'සැපයුම්කරුවන්', 'வழங்குநர்கள்'],
    backup: ['Backup & Restore', 'උපස්ථ සහ ප්‍රතිස්ථාපනය', 'காப்புப்பிரதி மற்றும் மீட்டெடுப்பு'],
    admin: ['Administrator Control Panel', 'පරිපාලක පාලක පුවරුව', 'நிர்வாகக் கட்டுப்பாட்டகம்'],
    settings: ['Company Settings', 'සමාගම් සැකසුම්', 'நிறுவன அமைப்புகள்'],
    about: ['About software', 'මෘදුකාංගය ගැන', 'மென்பொருள் பற்றி']
  };
  const staffLabel = ['Staff accounts', 'කාර්ය මණ්ඩල ගිණුම්', 'பணியாளர் கணக்குகள்'];
  let language = 'en';
  try { language = localStorage.getItem(key) || 'en'; } catch (_) {}
  if (!['en','si','ta'].includes(language)) language = 'en';
  // Only exact, known interface labels are translated; record values are untouched.
  const ui = {
    'Company name':['සමාගමේ නම','நிறுவனத்தின் பெயர்'], 'Business address':['ව්‍යාපාර ලිපිනය','வணிக முகவரி'],
    'Company email':['සමාගමේ විද්‍යුත් තැපෑල','நிறுவன மின்னஞ்சல்'], 'Full name':['සම්පූර්ණ නම','முழுப் பெயர்'],
    'Username':['පරිශීලක නාමය','பயனர் பெயர்'], 'Username or email':['පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල','பயனர் பெயர் அல்லது மின்னஞ்சல்'],
    'Password':['මුරපදය','கடவுச்சொல்'], 'Confirm password':['මුරපදය තහවුරු කරන්න','கடவுச்சொல்லை உறுதிப்படுத்தவும்'],
    'Current password':['වත්මන් මුරපදය','தற்போதைய கடவுச்சொல்'], 'New password':['නව මුරපදය','புதிய கடவுச்சொல்'],
    'Confirm new password':['නව මුරපදය තහවුරු කරන්න','புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்'],
    'Recovery email':['ගිණුම ප්‍රතිසාධනය සඳහා විද්‍යුත් තැපෑල','கணக்கு மீட்பு மின்னஞ்சல்'],
    'Eight-digit email code':['ඉලක්කම් අටක විද්‍යුත් තැපැල් කේතය','எட்டு இலக்க மின்னஞ்சல் குறியீடு'],
    'Account email':['ගිණුමේ විද්‍යුත් තැපෑල','கணக்கு மின்னஞ்சல்'], 'Role':['භූමිකාව','பங்கு'],
    'Notes':['සටහන්','குறிப்புகள்'], 'Terms & conditions':['නියම සහ කොන්දේසි','விதிமுறைகள் மற்றும் நிபந்தனைகள்'],
    'Line items':['භාණ්ඩ සහ සේවා','பொருட்கள் மற்றும் சேவைகள்'], 'Company / entity':['සමාගම / ආයතනය','நிறுவனம் / அமைப்பு'],
    'Product description':['භාණ්ඩ විස්තරය','பொருள் விளக்கம்'], 'Company logo':['සමාගම් ලාංඡනය','நிறுவன லோகோ'],
    'Display currency':['මුදල් ඒකකය','நாணயம்'], 'Date and number format':['දින සහ අංක ආකෘතිය','தேதி மற்றும் எண் வடிவம்'],
    'Save':['සුරකින්න','சேமிக்கவும்'], 'Cancel':['අවලංගු කරන්න','ரத்து செய்யவும்'], 'Close':['වසන්න','மூடவும்'],
    'Edit':['සංස්කරණය කරන්න','திருத்தவும்'], 'Delete':['මකන්න','நீக்கவும்'], 'Search':['සොයන්න','தேடவும்'],
    'Sign in':['ඇතුළු වන්න','உள்நுழையவும்'], 'Log out':['පිටවන්න','வெளியேறவும்'], 'Show':['පෙන්වන්න','காண்பிக்கவும்'],
    'Hide':['සඟවන්න','மறைக்கவும்'], 'Create invoice':['ඉන්වොයිසිය සාදන්න','விலைப்பட்டியல் உருவாக்கவும்'],
    'Create document':['ලේඛනය සාදන්න','ஆவணத்தை உருவாக்கவும்'], 'Add another item':['තවත් අයිතමයක් එක් කරන්න','மற்றொரு பொருளைச் சேர்க்கவும்']
  };
  const preview = {
    en: 'Preview: some interface labels are translated. Other screens and documents remain in English.',
    si: 'පෙරදසුන: සමහර අතුරුමුහුණත් ලේබල පරිවර්තනය කර ඇත. අනෙක් තිර සහ ලේඛන ඉංග්‍රීසියෙන් පවතී.',
    ta: 'முன்னோட்டம்: சில இடைமுக லேபிள்கள் மொழிபெயர்க்கப்பட்டுள்ளன. பிற திரைகள் மற்றும் ஆவணங்கள் ஆங்கிலத்தில் இருக்கும்.'
  };
  const original = new WeakMap();
  function translateInterface() {
    document.querySelectorAll('#pageContent label, #modalRoot label, #accessRoot label, #pageContent button, #modalRoot button, #accessRoot button').forEach(element => {
      element.childNodes.forEach(node => {
        if (node.nodeType !== 3) return;
        const text = node.nodeValue.trim();
        let english = original.get(node);
        if (!english && Object.prototype.hasOwnProperty.call(ui, text)) { english = text; original.set(node, text); }
        if (!english) return;
        const next = language === 'en' ? english : ui[english][language === 'si' ? 0 : 1];
        if (text !== next) node.nodeValue = node.nodeValue.replace(text, next);
      });
    });
  }
  function update() {
    const index = {en:0,si:1,ta:2}[language];
    for (const [view, base] of Object.entries(labels)) {
      // Company accounts manage their own staff here; the platform console is a different screen only the site owner has.
      const values = view === 'admin' && document.body.classList.contains('is-company') ? staffLabel : base;
      document.querySelectorAll('.nav-item[data-view="'+view+'"] > span:not(.nav-icon):not(.nav-count)').forEach(node => {
        if (node.textContent !== values[index]) node.textContent = values[index];
      });
    }
    translateInterface();
    const root = document.getElementById('pageContent');
    if (location.hash !== '#settings' || !root) return;
    const existing = root.querySelector('#language-preview');
    if (existing) {
      const select = existing.querySelector('#invoicey-language');
      const help = existing.querySelector('.setup-help');
      if (select && select.value !== language) select.value = language;
      if (help && help.textContent !== preview[language]) help.textContent = preview[language];
      return;
    }
    const section = document.createElement('section');
    section.id = 'language-preview';
    section.className = 'settings-panel';
    section.style.margin = '12px 0';
    section.innerHTML = '<label for="invoicey-language">Language / භාෂාව / மொழி</label> <select id="invoicey-language"><option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option></select><p class="setup-help"></p>';
    section.querySelector('.setup-help').textContent = preview[language];
    section.querySelector('select').value = language;
    section.querySelector('select').addEventListener('change', event => {
      language = event.target.value;
      try { localStorage.setItem(key, language); } catch (_) {}
      update();
    });
    root.insertBefore(section, root.firstChild);
  }
  new MutationObserver(update).observe(document.body, {childList:true,subtree:true});
  window.addEventListener('hashchange', update);
  update();
})();
