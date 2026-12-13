/* Language preview: interface labels only. Business records are never translated. */
(() => {
  'use strict';
  const key = 'invoicey.language.preview';
  const labels = {
    dashboard: ['Overview', 'Home', 'கண்ணோட்டம்'],
    quotations: ['Quotations & proformas', 'Quotations & Proformas', 'விலைப்புள்ளிகள் மற்றும் முன் விலைப்பட்டியல்கள்'],
    invoices: ['Invoices', 'Invoices', 'விலைப்பட்டியல்கள்'],
    payments: ['Payments', 'Payments', 'கொடுப்பனவுகள்'],
    projects: ['Projects', 'Projects', 'திட்டங்கள்'],
    'warranty-claims': ['Warranty claims', 'Warranty claims', 'உத்தரவாதக் கோரிக்கைகள்'],
    'goods-received': ['Goods received', 'ආපු බඩු', 'பெறப்பட்ட பொருட்கள்'],
    inventory: ['Inventory', 'Stock', 'சரக்குகள்'],
    properties: ['Resources', 'Resources', 'வளங்கள்'],
    services: ['Services', 'Services', 'சேவைகள்'],
    purchases: ['Purchases', 'Purchases', 'கொள்முதல்கள்'],
    expenses: ['Expenses', 'Expenses', 'செலவுகள்'],
    profits: ['Profit sharing', 'Profit බෙදීම', 'இலாபப் பகிர்வு'],
    reports: ['Reports', 'Reports', 'அறிக்கைகள்'],
    customers: ['Customers', 'Customers', 'வாடிக்கையாளர்கள்'],
    suppliers: ['Suppliers', 'Suppliers', 'வழங்குநர்கள்'],
    backup: ['Backup & Restore', 'Backup & Restore', 'காப்புப்பிரதி மற்றும் மீட்டெடுப்பு'],
    admin: ['Administrator Control Panel', 'Admin Control Panel', 'நிர்வாகக் கட்டுப்பாட்டகம்'],
    settings: ['Company Settings', 'Company Settings', 'நிறுவன அமைப்புகள்'],
    about: ['About software', 'Software එක ගැන', 'மென்பொருள் பற்றி']
  };
  const staffLabel = ['Staff accounts', 'Staff Accounts', 'பணியாளர் கணக்குகள்'];
  let language = 'en';
  try { language = localStorage.getItem(key) || 'en'; } catch (_) {}
  if (!['en','si','ta'].includes(language)) language = 'en';
  // Only exact, known interface labels are translated; record values are untouched.
  const ui = {
    'Company name':['Company නම','நிறுவனத்தின் பெயர்'], 'Business address':['Business Address','வணிக முகவரி'],
    'Company email':['Company Email','நிறுவன மின்னஞ்சல்'], 'Full name':['සම්පූර්ණ නම','முழுப் பெயர்'],
    'Username':['Username','பயனர் பெயர்'], 'Username or email':['Username හෝ Email','பயனர் பெயர் அல்லது மின்னஞ்சல்'],
    'Password':['Password','கடவுச்சொல்'], 'Confirm password':['Password එක ආයෙත් type කරන්න','கடவுச்சொல்லை உறுதிப்படுத்தவும்'],
    'Current password':['දැන් තියෙන Password','தற்போதைய கடவுச்சொல்'], 'New password':['අලුත් Password','புதிய கடவுச்சொல்'],
    'Confirm new password':['අලුත් Password එක ආයෙත් type කරන්න','புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்'],
    'Recovery email':['Recovery Email','கணக்கு மீட்பு மின்னஞ்சல்'],
    'Eight-digit email code':['Email එකට ආපු ඉලක්කම් 8 Code එක','எட்டு இலக்க மின்னஞ்சல் குறியீடு'],
    'Account email':['Account Email','கணக்கு மின்னஞ்சல்'], 'Role':['Role','பங்கு'],
    'Notes':['Notes','குறிப்புகள்'], 'Terms & conditions':['Terms & Conditions','விதிமுறைகள் மற்றும் நிபந்தனைகள்'],
    'Line items':['Items සහ Services','பொருட்கள் மற்றும் சேவைகள்'], 'Company / entity':['Company / ආයතනය','நிறுவனம் / அமைப்பு'],
    'Product description':['Product විස්තරය','பொருள் விளக்கம்'], 'Company logo':['Company Logo','நிறுவன லோகோ'],
    'Display currency':['Currency','நாணயம்'], 'Date and number format':['Date සහ Number Format','தேதி மற்றும் எண் வடிவம்'],
    'Save':['Save කරන්න','சேமிக்கவும்'], 'Cancel':['Cancel කරන්න','ரத்து செய்யவும்'], 'Close':['Close කරන්න','மூடவும்'],
    'Edit':['Edit','திருத்தவும்'], 'Delete':['Delete කරන්න','நீக்கவும்'], 'Search':['Search කරන්න','தேடவும்'],
    'Sign in':['Sign in','உள்நுழையவும்'], 'Log out':['Log out','வெளியேறவும்'], 'Show':['පෙන්නන්න','காண்பிக்கவும்'],
    'Hide':['හංගන්න','மறைக்கவும்'], 'Create invoice':['Invoice එකක් හදන්න','விலைப்பட்டியல் உருவாக்கவும்'],
    'Create document':['Document එක හදන්න','ஆவணத்தை உருவாக்கவும்'], 'Add another item':['තව Item එකක් Add කරන්න','மற்றொரு பொருளைச் சேர்க்கவும்']
  };
  const preview = {
    en: 'Preview: some interface labels are translated. Other screens and documents remain in English.',
    si: 'සමහර තැන් විතරයි සිංහලට තියෙන්නේ. අනිත් screens සහ documents English වලින්මයි.',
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
  // Language changed in another tab: follow it, so the screen is never half one language and half another.
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    language = ['si','ta'].includes(event.newValue) ? event.newValue : 'en';
    update();
  });
  update();
})();
