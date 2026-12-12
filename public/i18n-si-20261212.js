/* Sinhala (සිංහල) interface for itsme invoicey. English stays the default.
   Only fixed interface wording is translated (menus, buttons, headings, form labels, table headings, messages).
   Your own records - customer names, product names, notes, amounts - are never changed. */
(() => {
  'use strict';
  const KEY = 'invoicey.language.preview';
  const lang = () => { try { return localStorage.getItem(KEY) === 'si' ? 'si' : (localStorage.getItem(KEY) || 'en'); } catch (_) { return 'en'; } };
  const D = {
    // Menu
    'find a screen': 'තිරයක් සොයන්න', 'overview': 'දළ විශ්ලේෂණය', 'sales': 'විකුණුම්', 'quotations & proformas': 'මිල ගණන් සහ ප්‍රොෆෝමා', 'invoices': 'ඉන්වොයිසි', 'payments': 'ගෙවීම්', 'customers': 'පාරිභෝගිකයින්',
    'after-sales & projects': 'විකුණුමෙන් පසු සහ ව්‍යාපෘති', 'warranty claims': 'වගකීම් හිමිකම්', 'projects': 'ව්‍යාපෘති', 'stock & purchasing': 'තොගය සහ මිලදී ගැනීම්', 'inventory': 'තොගය', 'goods received': 'ලැබුණු භාණ්ඩ',
    'suppliers': 'සැපයුම්කරුවන්', 'services': 'සේවා', 'resources': 'සම්පත්', 'money & reports': 'මුදල් සහ වාර්තා', 'expenses': 'වියදම්', 'reports': 'වාර්තා', 'profit sharing': 'ලාභ බෙදාගැනීම', 'administration': 'පරිපාලනය',
    'company settings': 'සමාගම් සැකසුම්', 'administrator control panel': 'පරිපාලක පාලක පුවරුව', 'staff accounts': 'කාර්ය මණ්ඩල ගිණුම්', 'backup & restore': 'උපස්ථ සහ ප්‍රතිස්ථාපනය', 'help': 'උදව්', 'how to use the app': 'යෙදුම භාවිතා කරන ආකාරය',
    'android app': 'Android යෙදුම', 'download app': 'යෙදුම බාගන්න', 'about software': 'මෘදුකාංගය ගැන', 'privacy policy': 'පෞද්ගලිකත්ව ප්‍රතිපත්තිය', 'terms of service': 'සේවා කොන්දේසි', 'account deletion': 'ගිණුම මැකීම', 'log out': 'පිටවන්න',
    'no screens match. try another name.': 'ගැළපෙන තිරයක් නැත. වෙනත් නමක් උත්සාහ කරන්න.', 'business workspace': 'ව්‍යාපාර වැඩබිම', 'purchases': 'මිලදී ගැනීම්', 'company admin': 'සමාගම් පරිපාලක', 'workspace': 'වැඩබිම',
    // Dashboard
    'good morning.': 'සුභ උදෑසනක්.', 'good afternoon.': 'සුභ සන්ධ්‍යාවක්.', 'good evening.': 'සුභ සැන්දෑවක්.', 'here’s what’s happening across your business today.': 'අද ඔබේ ව්‍යාපාරයේ සිදුවන දේ මෙන්න.',
    'new quote': 'නව මිල ගණනක්', 'create invoice': 'ඉන්වොයිසියක් සාදන්න', 'new quotation': 'නව මිල ගණන', 'prepare an offer': 'දීමනාවක් සකස් කරන්න', 'record a sale': 'විකුණුමක් සටහන් කරන්න', 'add expense': 'වියදමක් එක් කරන්න',
    'keep costs up to date': 'වියදම් යාවත්කාලීනව තබන්න', 'add resource': 'සම්පතක් එක් කරන්න', 'register a company tool': 'සමාගමේ මෙවලමක් ලියාපදිංචි කරන්න', 'sales today': 'අද විකුණුම්', 'net profit this month': 'මෙම මාසයේ ශුද්ධ ලාභය',
    'below break-even': 'සම විච්ඡේද ලක්ෂ්‍යයට පහළින්', 'to collect': 'අයකර ගත යුතු', 'inventory at cost': 'පිරිවැය අනුව තොගය', 'sales & purchases': 'විකුණුම් සහ මිලදී ගැනීම්', 'a simple view of money moving through your business': 'ඔබේ ව්‍යාපාරය හරහා මුදල් ගමන් කරන ආකාරයේ සරල දසුනක්',
    'sales': 'විකුණුම්', 'a closer look': 'සමීප බැල්මක්', 'your month at a glance': 'ඔබේ මාසය එක බැල්මකින්', 'sales revenue': 'විකුණුම් ආදායම', 'purchases received': 'ලැබුණු මිලදී ගැනීම්', 'operating expenses': 'මෙහෙයුම් වියදම්', 'supplier balances': 'සැපයුම්කරුවන්ට ගෙවිය යුතු ශේෂ',
    'recent invoices': 'මෑත ඉන්වොයිසි', 'the latest activity from your customers': 'ඔබේ පාරිභෝගිකයින්ගේ නවතම ක්‍රියාකාරකම්', 'view all': 'සියල්ල බලන්න', 'invoice': 'ඉන්වොයිසිය', 'customer': 'පාරිභෝගිකයා', 'date': 'දිනය', 'amount': 'මුදල', 'status': 'තත්ත්වය',
    'pending': 'පොරොත්තුවෙන්', 'open': 'විවෘත', 'stock to watch': 'සැලකිලිමත් විය යුතු තොග', 'products at or below their reorder level': 'නැවත ඇණවුම් මට්ටමට හෝ ඊට පහළ භාණ්ඩ', 'all stock →': 'සියලු තොග →', 'everything is comfortably in stock.': 'සියල්ල ප්‍රමාණවත් ලෙස තොගයේ ඇත.',
    'customers to know': 'දැනගත යුතු පාරිභෝගිකයින්', 'your highest lifetime sales': 'ඔබේ ඉහළම සමස්ත විකුණුම්', 'all customers →': 'සියලු පාරිභෝගිකයින් →',
    // Common buttons / words
    'save': 'සුරකින්න', 'cancel': 'අවලංගු කරන්න', 'close': 'වසන්න', 'edit': 'සංස්කරණය', 'delete': 'මකන්න', 'remove': 'ඉවත් කරන්න', 'search': 'සොයන්න', 'sign in': 'ඇතුළු වන්න', 'show': 'පෙන්වන්න', 'hide': 'සඟවන්න', 'refresh': 'නැවුම් කරන්න', 'refresh data': 'දත්ත නැවුම් කරන්න',
    'print': 'මුද්‍රණය', 'save changes': 'වෙනස්කම් සුරකින්න', 'create document': 'ලේඛනය සාදන්න', 'required fields': 'අනිවාර්ය ක්ෂේත්‍ර', 'add': 'එක් කරන්න', 'back': 'ආපසු', 'next': 'ඊළඟ', 'yes': 'ඔව්', 'no': 'නැත', 'all': 'සියල්ල', 'none': 'කිසිවක් නැත',
    'dark mode': 'අඳුරු ප්‍රකාරය', 'light mode': 'ආලෝක ප්‍රකාරය', 'view': 'බලන්න', 'open record': 'වාර්තාව විවෘත කරන්න', 'adjust': 'සකසන්න', 'history': 'ඉතිහාසය', 'payment': 'ගෙවීම', 'to invoice': 'ඉන්වොයිසියට', 'upload': 'උඩුගත කරන්න', 'download': 'බාගන්න', 'clear filters': 'පෙරහන් ඉවත් කරන්න',
    'export csv': 'CSV අපනයනය', 'export excel': 'Excel අපනයනය', 'print / save pdf': 'මුද්‍රණය / PDF ලෙස සුරකින්න', 'new here? sign up': 'අලුත්ද? ලියාපදිංචි වන්න', 'forgot password? get a code by email': 'මුරපදය අමතකද? විද්‍යුත් තැපෑලෙන් කේතයක් ලබාගන්න', 'admin access': 'පරිපාලක ප්‍රවේශය',
    // Access screen
    'secure business workspace': 'ආරක්ෂිත ව්‍යාපාරික වැඩබිම', 'username': 'පරිශීලක නාමය', 'password': 'මුරපදය', 'username or email': 'පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල', 'confirm password': 'මුරපදය තහවුරු කරන්න', 'full name': 'සම්පූර්ණ නම', 'company name': 'සමාගමේ නම', 'company email': 'සමාගමේ විද්‍යුත් තැපෑල',
    'business address': 'ව්‍යාපාර ලිපිනය', 'help & account information': 'උදව් සහ ගිණුම් තොරතුරු', 'how to use': 'භාවිතා කරන ආකාරය', 'sign in with your company account. administrator sign-in uses the separate admin access step with a one-time code.': 'ඔබේ සමාගම් ගිණුමෙන් ඇතුළු වන්න. පරිපාලක ප්‍රවේශය වෙනම පියවරකි (එක් වරක් භාවිතා කළ හැකි කේතයක් සමඟ).',
    // Quotations / invoices
    'quotations & proforma invoices': 'මිල ගණන් සහ ප්‍රොෆෝමා ඉන්වොයිසි', 'all statuses': 'සියලු තත්ත්ව', 'draft': 'කෙටුම්පත', 'sent': 'යවන ලදී', 'converted': 'පරිවර්තනය කළා', 'document': 'ලේඛනය', 'project key': 'ව්‍යාපෘති යතුර', 'company': 'සමාගම', 'created': 'සාදන ලද', 'valid until': 'වලංගු දිනය', 'total': 'එකතුව', 'received': 'ලැබුණු', 'actions': 'ක්‍රියා',
    'awaiting payment': 'ගෙවීම බලාපොරොත්තුවෙන්', 'partially paid': 'අර්ධ වශයෙන් ගෙවා ඇත', 'paid': 'ගෙවා ඇත', 'credit balance': 'ණය ශේෂය', 'issued': 'නිකුත් කළ', 'due date': 'නියමිත දිනය', 'record payment': 'ගෙවීම සටහන් කරන්න', 'record receipt': 'රිසිට්පත සටහන් කරන්න', 'pay supplier': 'සැපයුම්කරුට ගෙවන්න',
    'create, follow up and print customer invoices.': 'පාරිභෝගික ඉන්වොයිසි සාදන්න, පසුවිපරම් කරන්න සහ මුද්‍රණය කරන්න.', 'prepare offers, request advances, connect expenses and convert the approved document into one final invoice.': 'මිල ගණන් සකස් කරන්න, අත්තිකාරම් ඉල්ලන්න, වියදම් සම්බන්ධ කරන්න සහ අනුමත ලේඛනය අවසාන ඉන්වොයිසියක් බවට හරවන්න.',
    'unpaid invoices can be edited safely. paid, converted or expense-linked invoices remain locked to protect accounting history.': 'නොගෙවූ ඉන්වොයිසි ආරක්ෂිතව සංස්කරණය කළ හැක. ගෙවූ, පරිවර්තනය කළ හෝ වියදම් සම්බන්ධිත ඉන්වොයිසි ගිණුම් ඉතිහාසය ආරක්ෂා කිරීමට අගුළු දමා ඇත.',
    'quotation and proforma documents do not reduce stock. conversion to a final invoice checks stock once and keeps advance payments and linked expenses.': 'මිල ගණන් සහ ප්‍රොෆෝමා ලේඛන තොගය අඩු නොකරයි. අවසාන ඉන්වොයිසියට පරිවර්තනයේදී තොගය එක් වරක් පරීක්ෂා කර අත්තිකාරම් ගෙවීම් සහ සම්බන්ධිත වියදම් රඳවා ගනී.',
    // Quotation/invoice form
    'prepare a clear quotation or estimate. products update stock only after conversion to an invoice; services never affect stock.': 'පැහැදිලි මිල ගණනක් හෝ ඇස්තමේන්තුවක් සකස් කරන්න. භාණ්ඩ තොගය යාවත්කාලීන වන්නේ ඉන්වොයිසියක් බවට පරිවර්තනයෙන් පසුවය; සේවා තොගයට බලපාන්නේ නැත.',
    'about this quotation': 'මෙම මිල ගණන ගැන', 'about this invoice': 'මෙම ඉන්වොයිසිය ගැන', 'about this document': 'මෙම ලේඛනය ගැන', 'quotation steps': 'මිල ගණන් පියවර', 'invoice steps': 'ඉන්වොයිසි පියවර', 'document steps': 'ලේඛන පියවර', 'complete each section, then create the document.': 'සෑම කොටසක්ම සම්පූර්ණ කර ලේඛනය සාදන්න.',
    'details': 'විස්තර', 'description': 'විස්තරය', 'items': 'අයිතම', 'terms': 'කොන්දේසි', 'notes & terms': 'සටහන් සහ කොන්දේසි', 'company / entity': 'සමාගම / ආයතනය', 'select a company or entity…': 'සමාගමක් හෝ ආයතනයක් තෝරන්න…', 'select a customer…': 'පාරිභෝගිකයෙකු තෝරන්න…', 'document type': 'ලේඛන වර්ගය', 'quotation': 'මිල ගණන', 'estimate': 'ඇස්තමේන්තුව',
    'sender details': 'යවන්නාගේ විස්තර', 'project name': 'ව්‍යාපෘතියේ නම', 'quote date': 'මිල ගණන් දිනය', 'status': 'තත්ත්වය', 'cover description': 'ආවරණ විස්තරය', '+ add a cover description (optional)': '+ ආවරණ විස්තරයක් එක් කරන්න (අවශ්‍ය නම්)', 'text style': 'අකුරු විලාසය', 'bold': 'තද', 'italic': 'ඇල', 'underline': 'යටින් ඉරක්', 'font size': 'අකුරු ප්‍රමාණය',
    'bullets': 'බුලට්', 'numbers': 'අංක', 'left': 'වම', 'center': 'මැද', 'right': 'දකුණ', 'undo': 'පසුගමනය', 'redo': 'නැවත කරන්න', 'clear': 'මකන්න', 'line items': 'භාණ්ඩ සහ සේවා', 'qty': 'ප්‍රමාණය', 'unit price': 'ඒකක මිල', 'disc. %': 'වට්ටම %', 'service': 'සේවාව', 'choose a product…': 'භාණ්ඩයක් තෝරන්න…',
    '+ add another item': '+ තවත් අයිතමයක් එක් කරන්න', 'add another item': 'තවත් අයිතමයක් එක් කරන්න', 'document discount (%)': 'ලේඛන වට්ටම (%)', 'tax rate (%)': 'බදු අනුපාතය (%)', 'document total': 'ලේඛන එකතුව', 'terms & conditions': 'නියම සහ කොන්දේසි', 'saved terms': 'සුරකින ලද කොන්දේසි', 'choose saved terms…': 'සුරකින ලද කොන්දේසි තෝරන්න…', 'add below': 'පහතට එක් කරන්න', 'save this text…': 'මෙම පෙළ සුරකින්න…',
    'bill to': 'බිල්පත', 'invoice date': 'ඉන්වොයිස් දිනය', 'warranty (months)': 'වගකීම (මාස)', 'payment received now': 'දැන් ලැබුණු ගෙවීම', 'amount received now': 'දැන් ලැබුණු මුදල', 'payment method': 'ගෙවීම් ක්‍රමය', 'cash': 'මුදල්', 'bank transfer': 'බැංකු හුවමාරුව', 'card': 'කාඩ්පත', 'cheque': 'චෙක්පත', 'mobile payment': 'ජංගම ගෙවීම', 'notes': 'සටහන්',
    'a new sale will be linked to this customer and deduct its products from inventory.': 'නව විකුණුම මෙම පාරිභෝගිකයාට සම්බන්ධ කර එහි භාණ්ඩ තොගයෙන් අඩු කරනු ඇත.', 'saving an invoice reduces product stock, records any payment received and connects all project costs to its project key.': 'ඉන්වොයිසියක් සුරැකීමෙන් භාණ්ඩ තොගය අඩු වේ, ලැබුණු ගෙවීම් සටහන් වේ, සහ සියලු ව්‍යාපෘති වියදම් එහි ව්‍යාපෘති යතුරට සම්බන්ධ වේ.',
    // Payments
    'keep customer receipts, proforma advances and supplier payments on one timeline.': 'පාරිභෝගික රිසිට්පත්, ප්‍රොෆෝමා අත්තිකාරම් සහ සැපයුම්කරු ගෙවීම් එකම කාලරේඛාවක තබන්න.', 'customer receipts': 'පාරිභෝගික රිසිට්පත්', 'payments received': 'ලැබුණු ගෙවීම්', 'proforma advances': 'ප්‍රොෆෝමා අත්තිකාරම්', 'advance payments recorded': 'සටහන් කළ අත්තිකාරම් ගෙවීම්', 'supplier payments': 'සැපයුම්කරු ගෙවීම්', 'payments made': 'කළ ගෙවීම්',
    'contact': 'සම්බන්ධතාව', 'reference': 'යොමුව', 'method': 'ක්‍රමය', 'payment ref.': 'ගෙවීම් යොමුව', 'customer receipt': 'පාරිභෝගික රිසිට්පත', 'record customer payment': 'පාරිභෝගික ගෙවීමක් සටහන් කරන්න', 'apply a receipt to an invoice and update its outstanding balance.': 'ඉන්වොයිසියකට රිසිට්පතක් යොදා එහි ගෙවිය යුතු ශේෂය යාවත්කාලීන කරන්න.', 'select an outstanding invoice…': 'ගෙවිය යුතු ඉන්වොයිසියක් තෝරන්න…',
    'payment date': 'ගෙවූ දිනය', 'amount received': 'ලැබුණු මුදල', 'save payment': 'ගෙවීම සුරකින්න', 'money applied to customer invoices. overpayments are tracked as customer credit.': 'පාරිභෝගික ඉන්වොයිසි සඳහා යෙදූ මුදල. වැඩිපුර ගෙවීම් පාරිභෝගික ණයක් ලෙස සටහන් වේ.',
    // Customers / suppliers
    'keep customer details close to their invoices, quotes and payment history.': 'පාරිභෝගික තොරතුරු ඔවුන්ගේ ඉන්වොයිසි, මිල ගණන් සහ ගෙවීම් ඉතිහාසය අසල තබන්න.', 'add customer': 'පාරිභෝගිකයෙකු එක් කරන්න', 'in your address book': 'ඔබේ ලිපිනපොතේ', 'outstanding': 'ගෙවිය යුතු', 'across all open invoices': 'සියලු විවෘත ඉන්වොයිසි හරහා', 'customer credits': 'පාරිභෝගික ණය', 'overpayments on account': 'ගිණුමේ වැඩිපුර ගෙවීම්', 'lifetime sales': 'සමස්ත විකුණුම්', 'due': 'ගෙවිය යුතු', 'up to date': 'යාවත්කාලීනයි', 'customer statement': 'පාරිභෝගික ප්‍රකාශය', 'view account': 'ගිණුම බලන්න',
    'name': 'නම', 'phone number': 'දුරකථන අංකය', 'email address': 'විද්‍යුත් තැපැල් ලිපිනය', 'address': 'ලිපිනය', 'keep the customer\'s contact details ready for transactions.': 'ගනුදෙනු සඳහා පාරිභෝගිකයාගේ සම්බන්ධතා තොරතුරු සූදානම්ව තබන්න.', 'keep the supplier\'s contact details ready for transactions.': 'ගනුදෙනු සඳහා සැපයුම්කරුගේ සම්බන්ධතා තොරතුරු සූදානම්ව තබන්න.',
    'manage vendors, incoming stock, purchase history and amounts you owe.': 'සැපයුම්කරුවන්, ලැබෙන තොග, මිලදී ගැනීම් ඉතිහාසය සහ ඔබ ගෙවිය යුතු මුදල් කළමනාකරණය කරන්න.', 'add supplier': 'සැපයුම්කරුවෙකු එක් කරන්න', 'your vendor list': 'ඔබේ සැපයුම්කරු ලැයිස්තුව', 'to pay': 'ගෙවිය යුතු', 'supplier balances due': 'සැපයුම්කරුවන්ට ගෙවිය යුතු ශේෂ', 'supplier credits': 'සැපයුම්කරු ණය', 'lifetime purchases': 'සමස්ත මිලදී ගැනීම්', 'balance due': 'ගෙවිය යුතු ශේෂය', 'supplier': 'සැපයුම්කරු', 'select a supplier…': 'සැපයුම්කරුවෙකු තෝරන්න…',
    // Inventory
    'track available stock, product costs and selling prices.': 'පවතින තොග, භාණ්ඩ පිරිවැය සහ විකුණුම් මිල ලුහුබඳින්න.', 'stock in / out': 'තොග ඇතුළු / පිටත', 'add product': 'භාණ්ඩයක් එක් කරන්න', 'products': 'භාණ්ඩ', 'catalog items': 'නාමාවලි අයිතම', 'units on hand': 'අතේ ඇති ඒකක', 'current weighted average cost': 'වත්මන් බර තබන ලද සාමාන්‍ය පිරිවැය', 'all stock levels': 'සියලු තොග මට්ටම්', 'low stock': 'අඩු තොගය', 'in stock': 'තොගයේ ඇත', 'all categories': 'සියලු ප්‍රවර්ග',
    'sku': 'SKU', 'category': 'ප්‍රවර්ගය', 'on hand': 'අතේ ඇති', 'purchase price': 'මිලදී ගැනීමේ මිල', 'selling price': 'විකුණුම් මිල', 'margin / unit': 'ලාභ / ඒකකය', 'purchase costs use a weighted average after each recorded purchase.': 'සෑම මිලදී ගැනීමකින් පසුවම මිලදී ගැනීමේ පිරිවැය බර තබන ලද සාමාන්‍යයක් භාවිතා කරයි.', 'realized product profitability': 'භාණ්ඩ ලාභදායිතාව',
    'product': 'භාණ්ඩය', 'type': 'වර්ගය', 'qty sold': 'විකුණූ ප්‍රමාණය', 'gross profit': 'දළ ලාභය', 'recorded': 'සටහන් කළ', 'set the product’s pricing and opening stock.': 'භාණ්ඩයේ මිල සහ ආරම්භක තොගය සකසන්න.', 'product name': 'භාණ්ඩයේ නම', 'sku or product code': 'SKU හෝ භාණ්ඩ කේතය', 'unit': 'ඒකකය', 'reorder when at': 'නැවත ඇණවුම් කරන මට්ටම', 'opening stock': 'ආරම්භක තොගය', 'purchase price / unit': 'මිලදී ගැනීමේ මිල / ඒකකය', 'selling price / unit': 'විකුණුම් මිල / ඒකකය',
    'product description': 'භාණ්ඩ විස්තරය', 'save product': 'භාණ්ඩය සුරකින්න', 'warranty (months) ': 'වගකීම (මාස)',
    // Purchases
    'receive supplier orders, update on-hand stock and follow supplier balances.': 'සැපයුම්කරු ඇණවුම් ලබාගන්න, තොගය යාවත්කාලීන කරන්න සහ සැපයුම්කරු ශේෂ අනුගමනය කරන්න.', 'record purchase': 'මිලදී ගැනීමක් සටහන් කරන්න', 'purchases this month': 'මෙම මාසයේ මිලදී ගැනීම්', 'stock received': 'ලැබුණු තොගය', 'unpaid purchases': 'නොගෙවූ මිලදී ගැනීම්', 'payments still due': 'තවමත් ගෙවිය යුතු', 'order': 'ඇණවුම', 'unit cost': 'ඒකක පිරිවැය', 'receive stock': 'තොගය භාර ගන්න',
    'enter the goods received and any supplier payment made today.': 'ලැබුණු භාණ්ඩ සහ අද කළ සැපයුම්කරු ගෙවීම් ඇතුළත් කරන්න.', 'amount paid now': 'දැන් ගෙවූ මුදල', 'supplier reference or notes': 'සැපයුම්කරු යොමුව හෝ සටහන්',
    // Services
    'create a reusable service catalog. service lines never change inventory.': 'නැවත භාවිතා කළ හැකි සේවා නාමාවලියක් සාදන්න. සේවා පේළි කිසිවිටෙක තොගය වෙනස් නොකරයි.', 'add service': 'සේවාවක් එක් කරන්න', 'service': 'සේවාව', 'code': 'කේතය', 'charge': 'ගාස්තුව', 'cost': 'පිරිවැය', 'service title': 'සේවාවේ මාතෘකාව', 'service code': 'සේවා කේතය', 'unit charge': 'ඒකක ගාස්තුව', 'estimated unit cost': 'ඇස්තමේන්තු ඒකක පිරිවැය', 'workmanship warranty (months)': 'වැඩ කරන ලද්දට වගකීම (මාස)', 'service description': 'සේවා විස්තරය', 'save service': 'සේවාව සුරකින්න',
    // Expenses
    'track operating costs, invoice links and project profit in one connected view.': 'මෙහෙයුම් වියදම්, ඉන්වොයිසි සම්බන්ධතා සහ ව්‍යාපෘති ලාභය එකම සම්බන්ධිත දසුනකින් ලුහුබඳින්න.', 'manage categories': 'ප්‍රවර්ග කළමනාකරණය', 'this month': 'මෙම මාසය', 'year to date': 'වසර ආරම්භයේ සිට', 'all expense categories': 'සියලු වියදම් ප්‍රවර්ග', 'invoice links': 'ඉන්වොයිසි සම්බන්ධතා', 'labour': 'ශ්‍රමය', 'materials': 'ද්‍රව්‍ය', 'transport': 'ප්‍රවාහනය', 'delivery': 'බෙදාහැරීම', 'fuel': 'ඉන්ධන', 'equipment': 'උපකරණ', 'subcontractor': 'උප කොන්ත්‍රාත්කරු', 'repairs': 'අලුත්වැඩියා', 'other': 'වෙනත්',
    'linked invoices': 'සම්බන්ධිත ඉන්වොයිසි', 'paid via': 'ගෙවූ ක්‍රමය', 'bills': 'බිල්පත්', 'overall expense and profit summary': 'සමස්ත වියදම් සහ ලාභ සාරාංශය', 'total recorded expenses': 'සටහන් කළ මුළු වියදම්', 'project profit total': 'ව්‍යාපෘති ලාභ එකතුව', 'overall net profit': 'සමස්ත ශුද්ධ ලාභය', 'expense type': 'වියදම් වර්ගය', 'general expense': 'සාමාන්‍ය වියදම', 'supplier / vendor': 'සැපයුම්කරු / වෙළෙන්දා', 'no supplier selected': 'සැපයුම්කරුවෙකු තෝරා නැත', 'no customer selected': 'පාරිභෝගිකයෙකු තෝරා නැත',
    'date ': 'දිනය', 'bills and receipts': 'බිල්පත් සහ රිසිට්පත්', 'no files selected': 'ගොනු තෝරා නැත', 'save expense': 'වියදම සුරකින්න', 'description ': 'විස්තරය', 'expense categories': 'වියදම් ප්‍රවර්ග', '+ add category': '+ ප්‍රවර්ගයක් එක් කරන්න', 'record one cost once and optionally link it to multiple invoices. quotations are not linked because they are not paid documents.': 'එක් වියදමක් එක් වරක් සටහන් කර අවශ්‍ය නම් ඉන්වොයිසි කිහිපයකට සම්බන්ධ කරන්න.',
    // Reports
    'explore daily, monthly or yearly performance and export the records you need.': 'දෛනික, මාසික හෝ වාර්ෂික කාර්ය සාධනය බලා ඔබට අවශ්‍ය වාර්තා අපනයනය කරන්න.', 'daily': 'දෛනික', 'monthly': 'මාසික', 'yearly': 'වාර්ෂික', 'from': 'සිට', 'to': 'දක්වා', 'all activity': 'සියලු ක්‍රියාකාරකම්', 'product profitability': 'භාණ්ඩ ලාභදායිතාව', 'proforma invoices': 'ප්‍රොෆෝමා ඉන්වොයිසි', 'profit': 'ලාභය', 'invoiced revenue': 'ඉන්වොයිස් කළ ආදායම', 'recorded business costs': 'සටහන් කළ ව්‍යාපාරික වියදම්', 'net profit': 'ශුද්ධ ලාභය', 'activity summary': 'ක්‍රියාකාරකම් සාරාංශය', 'period': 'කාලය', 'invoiced sales': 'ඉන්වොයිස් කළ විකුණුම්',
    // Projects, warranty, profit
    'follow each quotation through invoices and partner distribution.': 'සෑම මිල ගණනක්ම ඉන්වොයිසි සහ හවුල්කරුවන්ට බෙදාහැරීම දක්වා අනුගමනය කරන්න.', 'start with a quotation': 'මිල ගණනකින් ආරම්භ කරන්න', 'project / customer': 'ව්‍යාපෘතිය / පාරිභෝගිකයා', 'revenue': 'ආදායම', 'historic expenses': 'ඉතිහාසගත වියදම්', 'net profit ': 'ශුද්ධ ලාභය', 'company keeps': 'සමාගම රඳවා ගන්නේ', 'for partners': 'හවුල්කරුවන්ට', 'project profitability analysis': 'ව්‍යාපෘති ලාභදායිතා විශ්ලේෂණය',
    'track customer warranty cases separately from inventory.': 'පාරිභෝගික වගකීම් නඩු තොගයෙන් වෙන්ව ලුහුබඳින්න.', 'start non-stock warranty claim': 'තොග නොවන වගකීම් හිමිකමක් ආරම්භ කරන්න', 'open claims': 'විවෘත හිමිකම්', 'awaiting completion': 'සම්පූර්ණ කිරීම බලාපොරොත්තුවෙන්', 'replacements': 'ආදේශ කිරීම්', 'refunds': 'ආපසු ගෙවීම්', 'claim': 'හිමිකම', 'claim date': 'හිමිකම් දිනය', 'outcome': 'ප්‍රතිඵලය', 'no records yet': 'තවම වාර්තා නැත',
    'goods received for repair': 'අලුත්වැඩියාවට ලැබුණු භාණ්ඩ', 'receive goods for repair without linking them to inventory.': 'තොගයට සම්බන්ධ නොකර අලුත්වැඩියාවට භාණ්ඩ භාර ගන්න.', 'receive repair / damage item': 'අලුත්වැඩියා / හානි වූ භාණ්ඩයක් භාර ගන්න', 'receive repair goods': 'අලුත්වැඩියා භාණ්ඩ භාර ගන්න', 'save repair intake': 'අලුත්වැඩියා භාරගැනීම සුරකින්න',
    'add partner': 'හවුල්කරුවෙකු එක් කරන්න', 'calculate shares': 'කොටස් ගණනය කරන්න', 'company retained': 'සමාගම රඳවා ගත්', 'available for partners': 'හවුල්කරුවන්ට ලබාගත හැකි', 'partner percentages': 'හවුල්කරු ප්‍රතිශත', 'partner': 'හවුල්කරු', 'share': 'කොටස', 'calculated distributions': 'ගණනය කළ බෙදාහැරීම්', 'partner name': 'හවුල්කරුගේ නම', 'profit share (%)': 'ලාභ කොටස (%)',
    // Resources
    'your tools, their value, and every site they help build.': 'ඔබේ මෙවලම්, ඒවායේ වටිනාකම සහ ඒවා උපකාර වන සෑම ස්ථානයක්ම.', 'record site use': 'ස්ථාන භාවිතය සටහන් කරන්න', 'total resource value': 'මුළු සම්පත් වටිනාකම', 'company-owned resources': 'සමාගම සතු සම්පත්', 'tools and equipment': 'මෙවලම් සහ උපකරණ', 'usage records': 'භාවිත වාර්තා', 'add your first company resource to see its value and where it is used.': 'එහි වටිනාකම සහ භාවිතා වන ස්ථාන බැලීමට ඔබේ පළමු සමාගම් සම්පත එක් කරන්න.', 'add your first resource': 'ඔබේ පළමු සම්පත එක් කරන්න',
    'resource name': 'සම්පතේ නම', 'condition': 'තත්ත්වය', 'current location': 'වත්මන් ස්ථානය', 'purchase date': 'මිලදී ගත් දිනය', 'new': 'අලුත්', 'good': 'හොඳයි', 'fair': 'සාමාන්‍යයි', 'needs repair': 'අලුත්වැඩියා අවශ්‍යයි', 'retired': 'විශ්‍රාම ගත්',
    // Settings
    'manage this business profile, bank instructions, logo and standard document terms.': 'මෙම ව්‍යාපාර පැතිකඩ, බැංකු උපදෙස්, ලාංඡනය සහ සම්මත ලේඛන කොන්දේසි කළමනාකරණය කරන්න.', 'invoice design & saved terms': 'ඉන්වොයිස් නිර්මාණය සහ සුරකින ලද කොන්දේසි', 'design & templates': 'නිර්මාණ සහ ආකෘති', 'saved terms & conditions': 'සුරකින ලද නියම සහ කොන්දේසි', 'document numbers': 'ලේඛන අංක',
    'company profile': 'සමාගම් පැතිකඩ', 'edit profile & theme': 'පැතිකඩ සහ තේමාව සංස්කරණය', 'account recovery email': 'ගිණුම ප්‍රතිසාධන විද්‍යුත් තැපෑල', 'recovery email': 'ප්‍රතිසාධන විද්‍යුත් තැපෑල', 'current password': 'වත්මන් මුරපදය', 'send verification code': 'සත්‍යාපන කේතය යවන්න', 'eight-digit email code': 'ඉලක්කම් අටක විද්‍යුත් තැපැල් කේතය', 'verify and save email': 'තහවුරු කර විද්‍යුත් තැපෑල සුරකින්න',
    'regional display': 'ප්‍රාදේශීය දර්ශනය', 'save preferences': 'මනාප සුරකින්න', 'display currency': 'මුදල් ඒකකය', 'date and number format': 'දින සහ අංක ආකෘතිය', 'my profile': 'මගේ පැතිකඩ', 'save my profile': 'මගේ පැතිකඩ සුරකින්න', 'sound & notifications': 'ශබ්ද සහ දැනුම්දීම්', 'interface sounds': 'අතුරුමුහුණත් ශබ්ද', 'stock alerts': 'තොග අනතුරු ඇඟවීම්', 'signed-in devices': 'ඇතුළු වී ඇති උපාංග', 'log out all other devices': 'අනෙක් සියලු උපාංගවලින් පිටවන්න',
    'appearance & application updates': 'පෙනුම සහ යෙදුම් යාවත්කාලීන', 'appearance': 'පෙනුම', 'light': 'ආලෝක', 'dark': 'අඳුරු', 'installed version': 'ස්ථාපිත අනුවාදය', 'build date': 'ගොඩනැගූ දිනය', 'check for updates': 'යාවත්කාලීන සොයන්න', 'company user management': 'සමාගම් පරිශීලක කළමනාකරණය', 'manage users and permissions for this business.': 'මෙම ව්‍යාපාරයේ පරිශීලකයින් සහ අවසර කළමනාකරණය කරන්න.', 'users & permissions': 'පරිශීලකයින් සහ අවසර', 'activity log': 'ක්‍රියාකාරකම් සටහන', 'change password': 'මුරපදය වෙනස් කරන්න', 'add user': 'පරිශීලකයෙකු එක් කරන්න', 'role': 'භූමිකාව', 'permissions': 'අවසර', 'active': 'ක්‍රියාකාරී', 'full access': 'පූර්ණ ප්‍රවේශය',
    'edit company profile': 'සමාගම් පැතිකඩ සංස්කරණය', 'company identity': 'සමාගමේ අනන්‍යතාව', 'company or entity name': 'සමාගමේ හෝ ආයතනයේ නම', 'company logo': 'සමාගම් ලාංඡනය', 'contact numbers': 'සම්බන්ධතා අංක', 'website': 'වෙබ් අඩවිය', 'tax or registration number': 'බදු හෝ ලියාපදිංචි අංකය', 'bank name': 'බැංකුවේ නම', 'bank branch': 'බැංකු ශාඛාව', 'account holder name': 'ගිණුම් හිමියාගේ නම', 'account number': 'ගිණුම් අංකය', 'default terms & conditions': 'පෙරනිමි නියම සහ කොන්දේසි', 'save company': 'සමාගම සුරකින්න', 'invoice / document color': 'ඉන්වොයිස් / ලේඛන වර්ණය',
    // Backup / About
    'account backup & restore': 'ගිණුම් උපස්ථ සහ ප්‍රතිස්ථාපනය', 'create secure backup': 'ආරක්ෂිත උපස්ථයක් සාදන්න', 'download latest backup': 'නවතම උපස්ථය බාගන්න', 'restore from pc or phone': 'පරිගණකයෙන් හෝ දුරකථනයෙන් ප්‍රතිස්ථාපනය', 'restore selected backup': 'තෝරාගත් උපස්ථය ප්‍රතිස්ථාපනය කරන්න', 'recent account backup copies': 'මෑත ගිණුම් උපස්ථ පිටපත්', 'automatic': 'ස්වයංක්‍රීය', 'restore': 'ප්‍රතිස්ථාපනය',
    'about itsme invoicey': 'itsme invoicey ගැන', 'business management software for invoices, quotations, inventory, payments and reports.': 'ඉන්වොයිසි, මිල ගණන්, තොග, ගෙවීම් සහ වාර්තා සඳහා ව්‍යාපාර කළමනාකරණ මෘදුකාංගය.', 'business operations, kept clear.': 'ව්‍යාපාරික කටයුතු, පැහැදිලිව.', 'designed & developed by': 'නිර්මාණය සහ සංවර්ධනය', 'publisher': 'ප්‍රකාශකයා',
    // Document studio
    'saved terms and conditions': 'සුරකින ලද නියම සහ කොන්දේසි', 'your design': 'ඔබේ නිර්මාණය', 'letterhead': 'ලිපි ශීර්ෂය',
    "item code": "භාණ්ඩ කේතය",
    "item code (optional)": "භාණ්ඩ කේතය (අවශ්‍ය නම්)",
    "warn me when stock falls to": "තොගය මෙතෙක් අඩු වූ විට මට අනතුරු අඟවන්න",
    "stock you have now": "දැන් ඔබ සතුව ඇති තොගය",
    "in stock": "තොගයේ ඇත",
    "items in stock": "තොගයේ ඇති අයිතම",
    "profit per item": "අයිතමයක ලාභය",
    "add or remove stock": "තොගය එක් කරන්න හෝ අඩු කරන්න",
    "buying price (each)": "මිලදී ගැනීමේ මිල (එකකට)",
    "selling price (each)": "විකුණුම් මිල (එකකට)",
    "buying price": "මිලදී ගැනීමේ මිල",
    "your buying price is averaged each time you buy more, so your profit stays correct.": "ඔබ තවත් මිලදී ගන්නා සෑම විටම ඔබේ මිලදී ගැනීමේ මිල සාමාන්‍යය කෙරේ, එබැවින් ඔබේ ලාභය නිවැරදිව පවතී.",
    "profit on each product": "සෑම භාණ්ඩයකින්ම ලාභය",
    "what your stock cost you": "ඔබේ තොගයට වැය වූ මුදල",
    "products you sell": "ඔබ විකුණන භාණ්ඩ",
    "sold": "විකුණූ",
    "profit": "ලාභය",
    "cost (each)": "පිරිවැය (එකකට)",
    "stock value (at cost)": "තොග වටිනාකම (පිරිවැයට)",
    "all products": "සියලු භාණ්ඩ",
    "running low": "අඩු වෙමින්",
    "products that are running low": "අඩු වෙමින් පවතින භාණ්ඩ",
    "change stock": "තොගය වෙනස් කරන්න",
    "see what you have in stock, what it cost and what you sell it for.": "ඔබ සතුව ඇති තොග, ඒවාට වැය වූ මුදල සහ ඒවා විකුණන මිල බලන්න.",
    "add the name, the prices and how many you have now.": "නම, මිල ගණන් සහ දැන් ඔබ සතුව ඇති ප්‍රමාණය එක් කරන්න.",
    "counted in (pcs, kg, box…)": "ගණන් කරන ඒකකය (ඒකක, කි.ග්‍රෑ., පෙට්ටි…)",
    "add stock you bought": "මිලදී ගත් තොග එක් කරන්න",
    "stock received": "ලැබුණු තොග",
    "stock you received": "ඔබට ලැබුණු තොග",
    "average cost": "සාමාන්‍ය පිරිවැය",
    "invoices, tools, expenses…": "ඉන්වොයිසි, මෙවලම්, වියදම්…",
    "invoice number or customer": "ඉන්වොයිස් අංකය හෝ පාරිභෝගිකයා",
    "search customers, invoices, products...": "පාරිභෝගිකයින්, ඉන්වොයිසි, භාණ්ඩ සොයන්න...",
    // Misc
    'no records yet.': 'තවම වාර්තා නැත.', 'loading…': 'පූරණය වෙමින්…', 'bringing your workspace together…': 'ඔබේ වැඩබිම සූදානම් කරමින්…', 'couldn’t open your workspace': 'ඔබේ වැඩබිම විවෘත කළ නොහැකි විය', 'try again': 'නැවත උත්සාහ කරන්න', 'view all ': 'සියල්ල බලන්න', 'select': 'තෝරන්න', 'optional': 'අවශ්‍ය නම්', 'required': 'අනිවාර්යයි'
  };
  const NOUNS = {'invoices': 'ඉන්වොයිසි', 'invoice': 'ඉන්වොයිසිය', 'products': 'භාණ්ඩ', 'product': 'භාණ්ඩය', 'customers': 'පාරිභෝගිකයින්', 'customer': 'පාරිභෝගිකයා', 'suppliers': 'සැපයුම්කරුවන්', 'supplier': 'සැපයුම්කරු', 'services': 'සේවා', 'service': 'සේවාව', 'documents': 'ලේඛන', 'document': 'ලේඛනය', 'payments': 'ගෙවීම්', 'payment': 'ගෙවීම', 'projects': 'ව්‍යාපෘති', 'purchases': 'මිලදී ගැනීම්', 'purchase': 'මිලදී ගැනීම', 'expenses': 'වියදම්', 'expense': 'වියදම', 'users': 'පරිශීලකයින්', 'accounts': 'ගිණුම්', 'items': 'අයිතම', 'item': 'අයිතමය', 'lines': 'පේළි', 'line': 'පේළිය', 'claims': 'හිමිකම්', 'periods': 'කාල පරිච්ඡේද', 'resources': 'සම්පත්', 'categories': 'ප්‍රවර්ග', 'units': 'ඒකක', 'days': 'දින', 'backups': 'උපස්ථ'};
  const PATTERNS = [
    [/^(\d+) of (\d+) records$/i, (m) => m[2] + ' න් වාර්තා ' + m[1] + 'ක්'],
    [/^(\d+) (invoices|invoice|products|product|customers|customer|suppliers|supplier|services|service|documents|document|payments|payment|projects|purchases|purchase|expenses|expense|users|accounts|items|item|lines|line|claims|periods|resources|categories|units|backups)$/i, (m) => m[1] + ' ' + NOUNS[m[2].toLowerCase()]],
    [/^(\d+) (invoices|invoice) need attention$/i, (m) => 'අවධානය අවශ්‍ය ඉන්වොයිසි ' + m[1] + 'ක්'],
    [/^(\d+) products? · (\d+) below reorder level$/i, (m) => 'භාණ්ඩ ' + m[1] + ' · නැවත ඇණවුම් මට්ටමට පහළ ' + m[2]],
    [/^(\d+) need a restock$/i, (m) => m[1] + 'ක් නැවත තොග කළ යුතුයි'],
    [/^across (\d+) suppliers$/i, (m) => 'සැපයුම්කරුවන් ' + m[1] + ' දෙනෙකු හරහා'],
    [/^(\d+) accounts · maximum (\d+) users$/i, (m) => 'ගිණුම් ' + m[1] + ' · උපරිම පරිශීලකයින් ' + m[2]],
    [/^(\d+)% margin$/i, (m) => 'ලාභ ' + m[1] + '%'],
    [/^(\d+) lines · (\d+) (\w+)$/i, (m) => 'පේළි ' + m[1] + ' · ' + m[2] + ' ' + m[3]],
    [/^updated (.+)$/i, (m) => 'යාවත්කාලීන කළේ ' + m[1]],
    [/^data refreshed at (.+)$/i, (m) => 'දත්ත නැවුම් කළේ ' + m[1]]
  ];
  const originals = new WeakMap();
  let applying = false, timer = null;
  function translate(text) {
    const trimmed = text.replace(/\s+/g, ' ').trim(); if (!trimmed || trimmed.length > 260) return null;
    const lower = trimmed.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(D, lower)) return D[lower];
    for (const [re, fn] of PATTERNS) { const m = trimmed.match(re); if (m) return fn(m); }
    return null;
  }
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  function visit(root, si) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => { const p = n.parentElement; return p && !['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE'].includes(p.tagName) && !p.closest('[data-no-translate],.print-document,.ac-root,#ccPay') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }});
    let node;
    while ((node = walker.nextNode())) {
      const current = node.nodeValue, saved = originals.get(node);
      if (si) {
        const source = saved && current === saved.translated ? saved.original : current;
        const out = translate(source);
        if (out) { if (current !== out) { originals.set(node, {original: source, translated: out}); node.nodeValue = current.replace(current.trim(), out); } }
        else if (saved && current === saved.translated) { /* keep */ }
      } else if (saved && current.trim() === saved.translated) { node.nodeValue = current.replace(current.trim(), saved.original.trim()); originals.delete(node); }
    }
    root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(el => {
      if (el.closest('[data-no-translate],.print-document,.ac-root,#ccPay')) return;
      for (const a of ATTRS) {
        const v = el.getAttribute(a); if (!v) continue;
        const key = 'data-i18n-' + a;
        if (si) { const src = el.getAttribute(key) || v; const out = translate(src); if (out && v !== out) { el.setAttribute(key, src); el.setAttribute(a, out); } }
        else if (el.hasAttribute(key) && v !== el.getAttribute(key)) { el.setAttribute(a, el.getAttribute(key)); el.removeAttribute(key); }
      }
    });
  }
  function run() {
    timer = null; if (applying) return; applying = true;
    try {
      const si = lang() === 'si';
      document.documentElement.lang = si ? 'si' : 'en';
      document.body.classList.toggle('lang-si', si);
      if (si || document.body.dataset.i18nSi) { visit(document.body, si); document.body.dataset.i18nSi = si ? '1' : ''; }
      toggle();
    } finally { observer.takeRecords(); applying = false; }
  }
  function schedule() { if (!timer) timer = setTimeout(run, 120); }
  const observer = new MutationObserver(() => { if (!applying) schedule(); });

  // Visible English | සිංහල switch (top bar and sign-in page). A page reload keeps every screen consistent.
  function setLang(next) { try { localStorage.setItem(KEY, next); } catch (_) {} location.reload(); }
  function toggle() {
    const si = lang() === 'si';
    let box = document.getElementById('i18nToggle');
    if (!box) {
      box = document.createElement('div'); box.id = 'i18nToggle'; box.className = 'i18n-toggle'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language / භාෂාව');
      box.innerHTML = '<button type="button" data-lang="en">EN</button><button type="button" data-lang="si">සිං</button>';
      box.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b && b.dataset.lang !== lang()) setLang(b.dataset.lang); });
    }
    const host = !document.body.classList.contains('access-locked') && document.querySelector('.topbar-actions');
    if (host) { if (box.parentElement !== host) host.prepend(box); box.classList.add('inline'); }
    else { if (box.parentElement !== document.body) document.body.appendChild(box); box.classList.remove('inline'); }
    box.querySelector('[data-lang=en]').classList.toggle('active', !si); box.querySelector('[data-lang=si]').classList.toggle('active', si);
    box.dataset.noTranslate = '1';
  }
  observer.observe(document.body, {childList: true, subtree: true, characterData: false});
  window.addEventListener('hashchange', schedule);
  window.addEventListener('storage', e => { if (e.key === KEY) schedule(); });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'invoicey-language') setTimeout(() => location.reload(), 50); });
  run();
})();
