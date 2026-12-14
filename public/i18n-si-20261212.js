/* Sinhala (සිංහල) interface for itsme invoicey. English stays the default.
   Only fixed interface wording is translated (menus, buttons, headings, form labels, table headings, messages).
   Your own records - customer names, product names, notes, amounts - are never changed. */
(() => {
  'use strict';
  const KEY = 'invoicey.language.preview';
  const lang = () => { try { return localStorage.getItem(KEY) === 'si' ? 'si' : (localStorage.getItem(KEY) || 'en'); } catch (_) { return 'en'; } };
  const D = {
    // Menu
    'find a screen': 'Screen එකක් Search කරන්න', 'overview': 'Home', 'sales': 'Sales', 'quotations & proformas': 'Quotations & Proformas', 'invoices': 'Invoices', 'payments': 'Payments', 'customers': 'Customers',
    'after-sales & projects': 'After-sales සහ Projects', 'warranty claims': 'Warranty claims', 'projects': 'Projects', 'stock & purchasing': 'Stock සහ Purchases', 'inventory': 'Stock', 'goods received': 'ආපු බඩු',
    'suppliers': 'Suppliers', 'services': 'Services', 'resources': 'Resources', 'money & reports': 'සල්ලි සහ Reports', 'expenses': 'Expenses', 'reports': 'Reports', 'profit sharing': 'Profit බෙදීම', 'administration': 'Admin',
    'company settings': 'Company Settings', 'administrator control panel': 'Admin Control Panel', 'staff accounts': 'Staff Accounts', 'backup & restore': 'Backup & Restore', 'help': 'Help', 'how to use the app': 'App එක use කරන විදිහ',
    'android app': 'Android App', 'download app': 'App එක Download කරන්න', 'about software': 'Software එක ගැන', 'privacy policy': 'Privacy Policy', 'terms of service': 'Terms of Service', 'account deletion': 'Account එක Delete කිරීම', 'log out': 'Log out',
    'no screens match. try another name.': 'එහෙම Screen එකක් නෑ. වෙන නමක් type කරලා බලන්න.', 'business workspace': 'Business Workspace', 'purchases': 'Purchases', 'company admin': 'Company Admin', 'workspace': 'Workspace',
    // Dashboard
    'good morning.': 'Good morning!', 'good afternoon.': 'Good afternoon!', 'good evening.': 'Good evening!', 'here’s what’s happening across your business today.': 'අද ඔයාගේ business එකේ වෙන දේවල් මෙන්න.',
    'new quote': 'අලුත් Quotation', 'create invoice': 'Invoice එකක් හදන්න', 'new quotation': 'අලුත් Quotation', 'prepare an offer': 'Price එකක් හදන්න', 'record a sale': 'Sale එකක් දාන්න', 'add expense': 'Expense එකක් දාන්න',
    'keep costs up to date': 'වියදම් ඔක්කොම දාලා තියන්න', 'add resource': 'Resource එකක් Add කරන්න', 'register a company tool': 'Company එකේ tool එකක් Add කරන්න', 'sales today': 'අද Sales', 'net profit this month': 'මේ මාසේ Net Profit',
    'below break-even': 'Profit එකක් නෑ (Loss)', 'to collect': 'ගන්න තියෙන සල්ලි', 'inventory at cost': 'Stock වටිනාකම (ගත්ත ගානට)', 'sales & purchases': 'Sales සහ Purchases', 'a simple view of money moving through your business': 'ඔයාගේ business එකේ සල්ලි යන එන විදිහ',
    'sales': 'Sales', 'a closer look': 'තව විස්තර', 'your month at a glance': 'මේ මාසේ කෙටියෙන්', 'sales revenue': 'Sales වලින් ආපු සල්ලි', 'purchases received': 'ආපු Purchases', 'operating expenses': 'Business එකේ වියදම්', 'supplier balances': 'Suppliers ලට දෙන්න තියෙන සල්ලි',
    'recent invoices': 'අන්තිම Invoices', 'the latest activity from your customers': 'ඔයාගේ Customers ලගේ අලුත්ම වැඩ', 'view all': 'ඔක්කොම බලන්න', 'invoice': 'Invoice', 'customer': 'Customer', 'date': 'Date', 'amount': 'ගාන', 'status': 'Status',
    'pending': 'Pending', 'open': 'Open', 'stock to watch': 'ඉවර වෙන්න ළඟ Stock', 'products at or below their reorder level': 'ගොඩක් අඩු වෙලා තියෙන Products', 'all stock →': 'ඔක්කොම Stock →', 'everything is comfortably in stock.': 'හැම Product එකම ඇති තරම් Stock තියෙනවා.',
    'customers to know': 'ප්‍රධාන Customers', 'your highest lifetime sales': 'වැඩියෙන්ම ඔයාගෙන් ගත්ත අය', 'all customers →': 'ඔක්කොම Customers →',
    // Common buttons / words
    'save': 'Save කරන්න', 'cancel': 'Cancel කරන්න', 'close': 'Close කරන්න', 'edit': 'Edit', 'delete': 'Delete කරන්න', 'remove': 'අයින් කරන්න', 'search': 'Search කරන්න', 'sign in': 'Sign in', 'show': 'පෙන්නන්න', 'hide': 'හංගන්න', 'refresh': 'Refresh කරන්න', 'refresh data': 'Data Refresh කරන්න',
    'print': 'Print', 'save changes': 'වෙනස්කම් Save කරන්න', 'create document': 'Document එක හදන්න', 'required fields': 'අනිවාර්යයෙන් පුරවන්න ඕන තැන්', 'add': 'Add කරන්න', 'back': 'ආපහු', 'next': 'ඊළඟ', 'yes': 'ඔව්', 'no': 'නෑ', 'all': 'ඔක්කොම', 'none': 'මුකුත් නෑ',
    'dark mode': 'Dark mode', 'light mode': 'Light mode', 'view': 'බලන්න', 'open record': 'Record එක Open කරන්න', 'adjust': 'Stock වෙනස් කරන්න', 'history': 'History', 'payment': 'Payment', 'to invoice': 'Invoice එකක් කරන්න', 'upload': 'Upload කරන්න', 'download': 'Download කරන්න', 'clear filters': 'Filters අයින් කරන්න',
    'export csv': 'CSV Download කරන්න', 'export excel': 'Excel Download කරන්න', 'print / save pdf': 'Print / PDF Save කරන්න', 'new here? sign up': 'අලුත්ද? Sign up කරන්න', 'forgot password? get a code by email': 'Password අමතකද? Email එකට Code එකක් ගන්න', 'admin access': 'Admin Access',
    // Access screen
    'secure business workspace': 'ඔයාගේ business එකට ආරක්ෂිත තැනක්', 'username': 'Username', 'password': 'Password', 'username or email': 'Username හෝ Email', 'confirm password': 'Password එක ආයෙත් type කරන්න', 'full name': 'සම්පූර්ණ නම', 'company name': 'Company නම', 'company email': 'Company Email',
    'business address': 'Business Address', 'help & account information': 'Help සහ Account විස්තර', 'how to use': 'Use කරන විදිහ', 'sign in with your company account. administrator sign-in uses the separate admin access step with a one-time code.': 'ඔයාගේ company account එකෙන් Sign in වෙන්න. Admin කෙනෙක් නම් Admin Access button එක click කරන්න (එක පාරක් use කරන code එකක් එනවා).',
    // Quotations / invoices
    'quotations & proforma invoices': 'Quotations සහ Proforma Invoices', 'all statuses': 'ඔක්කොම Status', 'draft': 'Draft', 'sent': 'යැව්වා', 'converted': 'Invoice කළා', 'document': 'Document', 'project key': 'Project Key', 'company': 'Company', 'created': 'හැදුවේ', 'valid until': 'Valid වෙන්නේ මේ දවස වෙනකන්', 'total': 'Total', 'received': 'ලැබුණා', 'actions': 'Actions',
    'awaiting payment': 'Payment එක එනකන්', 'partially paid': 'ටිකක් ගෙවලා', 'paid': 'ගෙවලා ඉවරයි', 'credit balance': 'Credit Balance', 'issued': 'හැදුවේ', 'due date': 'ගෙවන්න ඕන දවස', 'record payment': 'Payment එක දාන්න', 'record receipt': 'Receipt එක දාන්න', 'pay supplier': 'Supplier ට ගෙවන්න',
    'create, follow up and print customer invoices.': 'Customer Invoices හදන්න, follow up කරන්න, Print කරන්න.', 'prepare offers, request advances, connect expenses and convert the approved document into one final invoice.': 'Quotation හදන්න, advance එකක් ඉල්ලන්න, වියදම් link කරන්න. Customer හරි කිව්වම ඒක Invoice එකක් කරන්න.',
    'unpaid invoices can be edited safely. paid, converted or expense-linked invoices remain locked to protect accounting history.': 'නොගෙවපු Invoices Edit කරන්න පුළුවන්. ගෙවපු, Quotation එකකින් හදපු හෝ expense link කරපු ඒවා Edit කරන්න බෑ. Accounts වැරදෙන්නේ නැති වෙන්න තමයි ඒ.',
    'quotation and proforma documents do not reduce stock. conversion to a final invoice checks stock once and keeps advance payments and linked expenses.': 'Quotation සහ Proforma වලින් Stock අඩු වෙන්නේ නෑ. Invoice එකක් කරද්දී Stock එක check කරනවා. Advance payments සහ link කරපු expenses එහෙමම තියෙනවා.',
    // Quotation/invoice form
    'prepare a clear quotation or estimate. products update stock only after conversion to an invoice; services never affect stock.': 'පැහැදිලි Quotation හෝ Estimate එකක් හදන්න. Stock අඩු වෙන්නේ Invoice එකක් කළාට පස්සේ විතරයි. Services වලින් Stock අඩු වෙන්නේ නෑ.',
    'about this quotation': 'මේ Quotation එක ගැන', 'about this invoice': 'මේ Invoice එක ගැන', 'about this document': 'මේ Document එක ගැන', 'quotation steps': 'Quotation Steps', 'invoice steps': 'Invoice Steps', 'document steps': 'Document Steps', 'complete each section, then create the document.': 'හැම කොටසක්ම පුරවලා Document එක හදන්න.',
    'details': 'විස්තර', 'description': 'විස්තරය', 'items': 'Items', 'terms': 'Terms', 'notes & terms': 'Notes සහ Terms', 'company / entity': 'Company / ආයතනය', 'select a company or entity…': 'Company එකක් Select කරන්න…', 'select a customer…': 'Customer කෙනෙක්ව Select කරන්න…', 'document type': 'Document වර්ගය', 'quotation': 'Quotation', 'estimate': 'Estimate',
    'sender details': 'යවන කෙනාගේ විස්තර', 'project name': 'Project එකේ නම', 'quote date': 'Quotation Date', 'status': 'Status', 'cover description': 'මුල් විස්තරය', '+ add a cover description (optional)': '+ මුල් විස්තරයක් දාන්න (ඕන නම්)', 'text style': 'Text Style', 'bold': 'Bold', 'italic': 'Italic', 'underline': 'Underline', 'font size': 'Font Size',
    'bullets': 'Bullets', 'numbers': 'Numbers', 'left': 'වම', 'center': 'මැද', 'right': 'දකුණ', 'undo': 'Undo', 'redo': 'Redo', 'clear': 'Clear කරන්න', 'line items': 'Items සහ Services', 'qty': 'Qty', 'unit price': 'එකක Price', 'disc. %': 'Discount %', 'service': 'Service', 'choose a product…': 'Product එකක් Select කරන්න…',
    '+ add another item': '+ තව Item එකක් Add කරන්න', 'add another item': 'තව Item එකක් Add කරන්න', 'document discount (%)': 'මුළු Bill එකට Discount (%)', 'signature': 'අත්සන (Signature)', 'signatures': 'Signatures (අත්සන්)', 'add signature': 'Signature එකක් දාන්න', 'save signature': 'Signature එක Save කරන්න', 'designation': 'තනතුර (Designation)', 'signature picture': 'Signature එකේ Photo එක',
'product photo': 'Product එකේ Photo එක', 'remove photo': 'Photo එක අයින් කරන්න',
'document discount': 'මුළු Bill එකට Discount', 'advance received now (0 if none)': 'දැන් ලැබුණ Advance එක (නැත්නම් 0)', 'tax rate (%)': 'Tax (%)', 'document total': 'මුළු Total', 'terms & conditions': 'Terms & Conditions', 'saved terms': 'Save කරපු Terms', 'choose saved terms…': 'Save කරපු Terms Select කරන්න…', 'add below': 'පහළට Add කරන්න', 'save this text…': 'මේ ටික Save කරන්න…',
    'bill to': 'Bill එක යන්නේ', 'invoice date': 'Invoice Date', 'warranty (months)': 'Warranty (මාස)', 'payment received now': 'දැන් ලැබුණ Payment', 'amount received now': 'දැන් ලැබුණ ගාන', 'payment method': 'Payment කරන විදිහ', 'cash': 'Cash', 'bank transfer': 'Bank Transfer', 'card': 'Card', 'cheque': 'Cheque', 'mobile payment': 'Mobile Payment', 'notes': 'Notes',
    'a new sale will be linked to this customer and deduct its products from inventory.': 'අලුත් Sale එක මේ Customer ට එකතු වෙනවා. ඒකේ තියෙන Products Stock එකෙන් අඩු වෙනවා.', 'saving an invoice reduces product stock, records any payment received and connects all project costs to its project key.': 'Invoice එක Save කළාම Stock අඩු වෙනවා, ලැබුණ Payment එක දැමෙනවා, Project එකේ වියදම් ඔක්කොම Project Key එකට link වෙනවා.',
    // Payments
    'keep customer receipts, proforma advances and supplier payments on one timeline.': 'Customer Receipts, Advance සහ Supplier Payments ඔක්කොම එක තැනක බලන්න.', 'customer receipts': 'Customer Receipts', 'payments received': 'ලැබුණ Payments', 'proforma advances': 'Proforma Advances', 'advance payments recorded': 'දාලා තියෙන Advance Payments', 'supplier payments': 'Supplier Payments', 'payments made': 'ගෙවපු Payments',
    'contact': 'Contact', 'reference': 'Reference', 'method': 'විදිහ', 'payment ref.': 'Payment Ref.', 'customer receipt': 'Customer Receipt', 'record customer payment': 'Customer Payment එකක් දාන්න', 'apply a receipt to an invoice and update its outstanding balance.': 'Invoice එකකට Payment එක දාන්න. ඉතුරු ගාන auto හැදෙනවා.', 'select an outstanding invoice…': 'තව ගෙවන්න තියෙන Invoice එකක් Select කරන්න…',
    'payment date': 'ගෙවපු දවස', 'amount received': 'ලැබුණ ගාන', 'save payment': 'Payment එක Save කරන්න', 'money applied to customer invoices. overpayments are tracked as customer credit.': 'Customer Invoices වලට දාපු සල්ලි. වැඩිපුර ගෙවපු ගාන Customer Credit විදිහට තියෙනවා.',
    // Customers / suppliers
    'keep customer details close to their invoices, quotes and payment history.': 'Customer විස්තර, Invoices, Quotations සහ Payments ඔක්කොම එක තැනක.', 'add customer': 'Customer කෙනෙක් Add කරන්න', 'in your address book': 'Save කරලා තියෙන', 'outstanding': 'ගෙවන්න තියෙන', 'across all open invoices': 'නොගෙවපු හැම Invoice එකකින්ම', 'customer credits': 'Customer Credits', 'overpayments on account': 'වැඩිපුර ගෙවපු සල්ලි', 'lifetime sales': 'මුළු Sales', 'due': 'ගෙවන්න තියෙන', 'up to date': 'ඔක්කොම ගෙවලා', 'customer statement': 'Customer Statement', 'view account': 'Account එක බලන්න',
    'name': 'නම', 'phone number': 'Phone Number', 'email address': 'Email Address', 'address': 'Address', 'keep the customer\'s contact details ready for transactions.': 'Customer ගේ Phone, Email විස්තර මෙතන දාන්න.', 'keep the supplier\'s contact details ready for transactions.': 'Supplier ගේ Phone, Email විස්තර මෙතන දාන්න.',
    'manage vendors, incoming stock, purchase history and amounts you owe.': 'Suppliers ලා, එන Stock, Purchases සහ ඔයා දෙන්න තියෙන සල්ලි බලන්න.', 'add supplier': 'Supplier කෙනෙක් Add කරන්න', 'your vendor list': 'ඔයාගේ Suppliers ලා', 'to pay': 'ගෙවන්න තියෙන', 'supplier balances due': 'Suppliers ලට දෙන්න තියෙන සල්ලි', 'supplier credits': 'Supplier Credits', 'lifetime purchases': 'මුළු Purchases', 'balance due': 'තව ගෙවන්න තියෙන ගාන', 'supplier': 'Supplier', 'select a supplier…': 'Supplier කෙනෙක්ව Select කරන්න…',
    // Inventory
    'track available stock, product costs and selling prices.': 'තියෙන Stock, ගත්ත ගාන සහ විකුණන ගාන බලන්න.', 'stock in / out': 'Stock දාන්න / අඩු කරන්න', 'add product': 'Product එකක් Add කරන්න', 'products': 'Products', 'catalog items': 'විකුණන Products', 'units on hand': 'Stock එකේ තියෙන ගාන', 'current weighted average cost': 'Stock එකට ගිය සල්ලි', 'all stock levels': 'ඔක්කොම Products', 'low stock': 'අඩු වෙන Stock', 'in stock': 'Stock තියෙනවා', 'all categories': 'ඔක්කොම Categories',
    'sku': 'Item Code', 'category': 'Category', 'on hand': 'Stock තියෙන ගාන', 'purchase price': 'ගන්න Price', 'selling price': 'විකුණන Price', 'margin / unit': 'එකකින් Profit', 'purchase costs use a weighted average after each recorded purchase.': 'හැම Purchase එකකට පස්සෙම ගන්න ගානේ average එක හැදෙනවා.', 'realized product profitability': 'Product වලින් ආපු Profit',
    'product': 'Product', 'type': 'වර්ගය', 'qty sold': 'විකුණපු ගාන', 'gross profit': 'Profit', 'recorded': 'දාලා තියෙන', 'set the product’s pricing and opening stock.': 'Product එකේ ගාන සහ දැන් තියෙන Stock දාන්න.', 'product name': 'Product නම', 'sku or product code': 'Item Code හෝ Product Code', 'unit': 'Unit', 'reorder when at': 'ආයෙත් ගන්න ඕන ගාන', 'opening stock': 'දැන් තියෙන Stock', 'purchase price / unit': 'ගන්න Price (එකකට)', 'selling price / unit': 'විකුණන Price (එකකට)',
    'product description': 'Product විස්තරය', 'save product': 'Product එක Save කරන්න', 'warranty (months) ': 'Warranty (මාස)',
    // Purchases
    'receive supplier orders, update on-hand stock and follow supplier balances.': 'Supplier ගෙන් එන බඩු දාන්න, Stock update කරන්න, දෙන්න තියෙන සල්ලි බලන්න.', 'record purchase': 'Purchase එකක් දාන්න', 'purchases this month': 'මේ මාසේ Purchases', 'stock received': 'ආපු Stock', 'unpaid purchases': 'නොගෙවපු Purchases', 'payments still due': 'තව ගෙවන්න තියෙන', 'order': 'Order', 'unit cost': 'එකක Cost', 'receive stock': 'ගත්ත Stock දාන්න',
    'enter the goods received and any supplier payment made today.': 'ආපු බඩු සහ අද Supplier ට ගෙවපු ගාන දාන්න.', 'amount paid now': 'දැන් ගෙවන ගාන', 'supplier reference or notes': 'Supplier Reference හෝ Notes',
    // Services
    'create a reusable service catalog. service lines never change inventory.': 'ආයෙ ආයෙත් use කරන Services list එකක් හදන්න. Services වලින් Stock වෙනස් වෙන්නේ නෑ.', 'add service': 'Service එකක් Add කරන්න', 'service': 'Service', 'code': 'Code', 'charge': 'ගාස්තුව', 'cost': 'Cost', 'service title': 'Service නම', 'service code': 'Service Code', 'unit charge': 'එකකට ගාස්තුව', 'estimated unit cost': 'එකකට යන වියදම (දළ වශයෙන්)', 'workmanship warranty (months)': 'වැඩේට Warranty (මාස)', 'service description': 'Service විස්තරය', 'save service': 'Service එක Save කරන්න',
    // Expenses
    'track operating costs, invoice links and project profit in one connected view.': 'වියදම්, link කරපු Invoices සහ Project Profit එක තැනක බලන්න.', 'manage categories': 'Categories හදන්න', 'this month': 'මේ මාසේ', 'year to date': 'මේ අවුරුද්දේ අද වෙනකන්', 'all expense categories': 'ඔක්කොම Expense Categories', 'invoice links': 'Invoice Links', 'labour': 'කුලී වැඩ (Labour)', 'materials': 'බඩු (Materials)', 'transport': 'Transport', 'delivery': 'Delivery', 'fuel': 'තෙල් (Fuel)', 'equipment': 'Equipment', 'subcontractor': 'Sub-contractor', 'repairs': 'Repairs', 'other': 'වෙන දේවල්',
    'linked invoices': 'Link කරපු Invoices', 'paid via': 'ගෙවපු විදිහ', 'bills': 'Bills', 'overall expense and profit summary': 'වියදම් සහ Profit කෙටියෙන්', 'total recorded expenses': 'මුළු වියදම්', 'project profit total': 'Projects වල මුළු Profit', 'overall net profit': 'මුළු Net Profit', 'expense type': 'Expense වර්ගය', 'general expense': 'සාමාන්‍ය වියදම', 'supplier / vendor': 'Supplier', 'no supplier selected': 'Supplier කෙනෙක් Select කරලා නෑ', 'no customer selected': 'Customer කෙනෙක් Select කරලා නෑ',
    'date ': 'Date', 'bills and receipts': 'Bills සහ Receipts', 'no files selected': 'Files Select කරලා නෑ', 'save expense': 'Expense එක Save කරන්න', 'description ': 'විස්තරය', 'expense categories': 'Expense Categories', '+ add category': '+ Category එකක් Add කරන්න', 'record one cost once and optionally link it to multiple invoices. quotations are not linked because they are not paid documents.': 'වියදමක් එක පාරක් දාන්න. ඕන නම් Invoices කිහිපයකට link කරන්න. Quotations වලට link කරන්න බෑ, මොකද ඒවා ගෙවන ඒවා නෙවෙයි.',
    // Reports
    'explore daily, monthly or yearly performance and export the records you need.': 'දවස, මාසේ, අවුරුද්ද අනුව business එක බලන්න, ඕන Reports Download කරන්න.', 'daily': 'දවස් අනුව', 'monthly': 'මාස අනුව', 'yearly': 'අවුරුදු අනුව', 'from': 'From', 'to': 'To', 'all activity': 'ඔක්කොම වැඩ', 'product profitability': 'Product Profit', 'proforma invoices': 'Proforma Invoices', 'profit': 'Profit', 'invoiced revenue': 'Invoice කරපු සල්ලි', 'recorded business costs': 'Business එකේ වියදම්', 'net profit': 'Net Profit', 'activity summary': 'වැඩ කෙටියෙන්', 'period': 'කාලය', 'invoiced sales': 'Invoice කරපු Sales',
    // Projects, warranty, profit
    'follow each quotation through invoices and partner distribution.': 'හැම Quotation එකක්ම Invoice වෙලා Partners ලට සල්ලි බෙදෙනකන් බලන්න.', 'start with a quotation': 'Quotation එකකින් පටන් ගන්න', 'project / customer': 'Project / Customer', 'revenue': 'ආදායම', 'historic expenses': 'පරණ වියදම්', 'net profit ': 'Net Profit', 'company keeps': 'Company එක තියාගන්නේ', 'for partners': 'Partners ලට', 'project profitability analysis': 'Project Profit විස්තර',
    'track customer warranty cases separately from inventory.': 'Customers ලගේ Warranty වැඩ Stock එකෙන් වෙනම බලාගන්න.', 'start non-stock warranty claim': 'Stock එකේ නැති Warranty Claim එකක් දාන්න', 'open claims': 'ඉවර නැති Claims', 'awaiting completion': 'ඉවර වෙනකන්', 'replacements': 'අලුත් එකක් දීපු', 'refunds': 'සල්ලි ආපහු දීපු', 'claim': 'Claim', 'claim date': 'Claim Date', 'outcome': 'අන්තිම Result', 'no records yet': 'තාම Records නෑ',
    'goods received for repair': 'Repair කරන්න ගත්ත බඩු', 'receive goods for repair without linking them to inventory.': 'Stock එකට දාන්නේ නැතුව Repair එකට බඩු ගන්න.', 'receive repair / damage item': 'Repair / කැඩුණ බඩුවක් ගන්න', 'receive repair goods': 'Repair බඩු ගන්න', 'save repair intake': 'Repair එක Save කරන්න',
    'add partner': 'Partner කෙනෙක් Add කරන්න', 'calculate shares': 'කොටස් Calculate කරන්න', 'company retained': 'Company එක තියාගත්ත', 'available for partners': 'Partners ලට බෙදන්න පුළුවන්', 'partner percentages': 'Partners ලගේ %', 'partner': 'Partner', 'share': 'කොටස', 'calculated distributions': 'Calculate කරපු බෙදීම්', 'partner name': 'Partner නම', 'profit share (%)': 'Profit කොටස (%)',
    // Resources
    'your tools, their value, and every site they help build.': 'ඔයාගේ tools, ඒවායේ වටිනාකම සහ use කරන sites.', 'record site use': 'Site එකේ use කළා කියලා දාන්න', 'total resource value': 'Resources වල මුළු වටිනාකම', 'company-owned resources': 'Company එකේ Resources', 'tools and equipment': 'Tools සහ Equipment', 'usage records': 'Use කරපු Records', 'add your first company resource to see its value and where it is used.': 'පළවෙනි Resource එක Add කරන්න. එතකොට වටිනාකම සහ use කරන තැන් බලන්න පුළුවන්.', 'add your first resource': 'පළවෙනි Resource එක Add කරන්න',
    'resource name': 'Resource නම', 'condition': 'තියෙන තත්ත්වය', 'current location': 'දැන් තියෙන තැන', 'purchase date': 'ගත්ත Date', 'new': 'අලුත්', 'good': 'හොඳයි', 'fair': 'සාමාන්‍යයි', 'needs repair': 'Repair කරන්න ඕන', 'retired': 'දැන් use කරන්නේ නෑ',
    // Settings
    'manage this business profile, bank instructions, logo and standard document terms.': 'Business විස්තර, Bank විස්තර, Logo සහ Terms මෙතනින් හදන්න.', 'invoice design & saved terms': 'Invoice Design සහ Save කරපු Terms', 'design & templates': 'Design සහ Templates', 'saved terms & conditions': 'Save කරපු Terms & Conditions', 'document numbers': 'Document Numbers',
    'company profile': 'Company Profile', 'edit profile & theme': 'Profile සහ Theme Edit කරන්න', 'account recovery email': 'Account Recovery Email', 'recovery email': 'Recovery Email', 'current password': 'දැන් තියෙන Password', 'send verification code': 'Verification Code එක යවන්න', 'eight-digit email code': 'Email එකට ආපු ඉලක්කම් 8 Code එක', 'verify and save email': 'Verify කරලා Email එක Save කරන්න',
    'regional display': 'Currency සහ Date', 'save preferences': 'Settings Save කරන්න', 'display currency': 'Currency', 'date and number format': 'Date සහ Number Format', 'my profile': 'මගේ Profile', 'save my profile': 'මගේ Profile එක Save කරන්න', 'sound & notifications': 'Sound සහ Notifications', 'interface sounds': 'Button Sounds', 'stock alerts': 'Stock Alerts', 'signed-in devices': 'Sign in වෙලා තියෙන Devices', 'log out all other devices': 'අනිත් හැම Device එකකින්ම Log out කරන්න',
    'appearance & application updates': 'පෙනුම සහ App Updates', 'appearance': 'පෙනුම', 'light': 'Light', 'dark': 'Dark', 'installed version': 'දැන් තියෙන Version', 'build date': 'Version හැදුව Date', 'check for updates': 'Updates තියෙනවද බලන්න', 'company user management': 'Company Users', 'manage users and permissions for this business.': 'මේ business එකේ Users ලා සහ Permissions හදන්න.', 'users & permissions': 'Users සහ Permissions', 'activity log': 'Activity Log', 'change password': 'Password වෙනස් කරන්න', 'add user': 'User කෙනෙක් Add කරන්න', 'role': 'Role', 'permissions': 'Permissions', 'active': 'Active', 'full access': 'Full Access',
    'edit company profile': 'Company Profile Edit කරන්න', 'company identity': 'Company විස්තර', 'company or entity name': 'Company හෝ ආයතනයේ නම', 'company logo': 'Company Logo', 'contact numbers': 'Phone Numbers', 'website': 'Website', 'tax or registration number': 'Tax හෝ Registration Number', 'bank name': 'Bank නම', 'bank branch': 'Bank Branch', 'account holder name': 'Account එක තියෙන කෙනාගේ නම', 'account number': 'Account Number', 'default terms & conditions': 'හැම වෙලේම වැටෙන Terms & Conditions', 'save company': 'Company විස්තර Save කරන්න', 'invoice / document color': 'Invoice / Document පාට',
    // Backup / About
    'account backup & restore': 'Account Backup & Restore', 'create secure backup': 'Backup එකක් හදන්න', 'download latest backup': 'අලුත්ම Backup එක Download කරන්න', 'restore from pc or phone': 'PC හෝ Phone එකෙන් Restore කරන්න', 'restore selected backup': 'Select කරපු Backup එක Restore කරන්න', 'recent account backup copies': 'අන්තිමට හදපු Backups', 'automatic': 'Auto', 'restore': 'Restore කරන්න',
    'about itsme invoicey': 'itsme invoicey ගැන', 'business management software for invoices, quotations, inventory, payments and reports.': 'Invoices, Quotations, Stock, Payments සහ Reports වලට Business Software එකක්.', 'business operations, kept clear.': 'Business වැඩ, පැහැදිලිව.', 'designed & developed by': 'Design කරලා හැදුවේ', 'publisher': 'Publisher',
    // Document studio
    'saved terms and conditions': 'Save කරපු Terms & Conditions', 'your design': 'ඔයාගේ Design', 'letterhead': 'Letterhead',
    "item code": "Item Code",
    "item code (optional)": "Item Code (ඕන නම්)",
    "warn me when stock falls to": "Stock මෙච්චරට අඩු වුණාම කියන්න",
    "stock you have now": "දැන් තියෙන Stock",
    "in stock": "Stock තියෙනවා",
    "items in stock": "Stock එකේ තියෙන Items",
    "profit per item": "එකකින් Profit",
    "add or remove stock": "Stock දාන්න හෝ අඩු කරන්න",
    "buying price (each)": "ගන්න Price (එකකට)",
    "selling price (each)": "විකුණන Price (එකකට)",
    "buying price": "ගන්න Price",
    "your buying price is averaged each time you buy more, so your profit stays correct.": "තව ගන්න හැම පාරම ගන්න ගානේ average එක හැදෙනවා. ඒ නිසා Profit එක හරියටම තියෙනවා.",
    "profit on each product": "හැම Product එකකින්ම Profit",
    "what your stock cost you": "Stock එකට ගිය සල්ලි",
    "products you sell": "ඔයා විකුණන Products",
    "sold": "විකුණපු",
    "profit": "Profit",
    "cost (each)": "Cost (එකකට)",
    "stock value (at cost)": "Stock වටිනාකම (ගත්ත ගානට)",
    "all products": "ඔක්කොම Products",
    "running low": "ඉවර වෙන්න ළඟයි",
    "products that are running low": "ඉවර වෙන්න ළඟ Products",
    "change stock": "Stock වෙනස් කරන්න",
    "see what you have in stock, what it cost and what you sell it for.": "තියෙන Stock, ඒකට ගිය ගාන සහ විකුණන ගාන බලන්න.",
    "add the name, the prices and how many you have now.": "නම, Price සහ දැන් තියෙන ගාන දාන්න.",
    "counted in (pcs, kg, box…)": "ගණන් කරන විදිහ (pcs, kg, box…)",
    "add stock you bought": "ගත්ත Stock දාන්න",
    "stock received": "ආපු Stock",
    "stock you received": "ඔයාට ආපු Stock",
    "average cost": "Average Cost",
    "invoices, tools, expenses…": "Invoices, Tools, Expenses…",
    "invoice number or customer": "Invoice Number හෝ Customer",
    "search customers, invoices, products...": "Customers, Invoices, Products Search කරන්න...",
    // Misc
    'no records yet.': 'තාම Records නෑ.', 'loading…': 'Loading…', 'bringing your workspace together…': 'ඔයාගේ Workspace එක ලෑස්ති වෙනවා…', 'couldn’t open your workspace': 'Workspace එක Open කරන්න බැරි වුණා', 'try again': 'ආයෙත් try කරන්න', 'view all ': 'ඔක්කොම බලන්න', 'select': 'Select කරන්න', 'optional': 'ඕන නම්', 'required': 'අනිවාර්යයි',
    // Sign up and password reset
    'create a business workspace': 'Business එකට Account එකක්', 'create new account': 'අලුත් Account එකක් හදන්න', 'your details are saved while you check your email. you can safely switch apps and return without losing this form.': 'Email එක බලන්න ගියාට ඔයා ලියපු විස්තර මැකෙන්නේ නෑ. වෙන App එකකට ගිහින් ආයෙත් එන්න පුළුවන්.', 'step 1: user and business details': 'Step 1: ඔයාගේ සහ Business එකේ විස්තර', 'enter the information below. selecting next sends a six-digit verification code to your email.': 'පහළ විස්තර පුරවන්න. Next click කළාම Email එකට ඉලක්කම් 6 Code එකක් එනවා.', 'contact number': 'Phone Number', 'company or business name': 'Company හෝ Business එකේ නම', 'company contact email': 'Company Email', 'the username is suggested from your email and can be edited.': 'ඔයාගේ Email එකෙන් Username එකක් දාලා තියෙනවා. ඕන නම් වෙනස් කරන්න.', 'step 2: verify your email': 'Step 2: Email එක Verify කරන්න', 'we sent a six-digit code to': 'ඉලක්කම් 6 Code එකක් යැව්වේ', '. switching apps will not clear your details.': '. වෙන App එකකට ගියාට ඔයාගේ විස්තර මැකෙන්නේ නෑ.', 'six-digit verification code': 'ඉලක්කම් 6 Verification Code එක', 'check your inbox and spam folder. the code expires in 5 minutes and can be used once.': 'Inbox එකයි Spam folder එකයි බලන්න. Code එක මිනිත්තු 5යි වැඩ. එක පාරයි use කරන්න පුළුවන්.', 'step 3: create your password': 'Step 3: Password එකක් හදන්න', 'your email is verified. create a password to finish setting up your private workspace.': 'Email එක Verify වුණා. Password එකක් හදලා Account එක හදලා ඉවර කරන්න.', 'new password (12 characters minimum)': 'අලුත් Password (අඩුම තරමේ Characters 12ක්)', 'only non-sensitive draft details are kept in this browser session. your otp and password are never stored.': 'මේ Browser එකේ තියාගන්නේ සාමාන්‍ය විස්තර විතරයි. OTP Code එක සහ Password එක Save වෙන්නේ නෑ.', 'enter your verified account email. if you already have a code, enter it below.': 'Account එක හදද්දී දීපු Email එක දාන්න. දැනටමත් Code එකක් තියෙනවා නම් පහළට දාන්න.', 'for first-time admin access, request an administrator setup code here.': 'Admin Access පළවෙනි පාර නම්, Admin setup code එකක් මෙතනින් ඉල්ලන්න.'
  };
  const NOUNS = {'invoices': 'Invoices', 'invoice': 'Invoice', 'products': 'Products', 'product': 'Product', 'customers': 'Customers', 'customer': 'Customer', 'suppliers': 'Suppliers', 'supplier': 'Supplier', 'services': 'Services', 'service': 'Service', 'documents': 'Documents', 'document': 'Document', 'payments': 'Payments', 'payment': 'Payment', 'projects': 'Projects', 'purchases': 'Purchases', 'purchase': 'Purchase', 'expenses': 'Expenses', 'expense': 'Expense', 'users': 'Users', 'accounts': 'Accounts', 'items': 'Items', 'item': 'Item', 'lines': 'Lines', 'line': 'Line', 'claims': 'Claims', 'periods': 'Periods', 'resources': 'Resources', 'categories': 'Categories', 'units': 'Units', 'days': 'දවස්', 'backups': 'Backups'};
  const PATTERNS = [
    [/^(\d+) of (\d+) records$/i, (m) => 'Records ' + m[2] + 'න් ' + m[1] + 'ක්'],
    [/^(\d+) (invoices|invoice|products|product|customers|customer|suppliers|supplier|services|service|documents|document|payments|payment|projects|purchases|purchase|expenses|expense|users|accounts|items|item|lines|line|claims|periods|resources|categories|units|backups)$/i, (m) => m[1] + ' ' + NOUNS[m[2].toLowerCase()]],
    [/^(\d+) (invoices|invoice) need attention$/i, (m) => 'බලන්න ඕන Invoices ' + m[1] + 'ක්'],
    [/^(\d+) products? · (\d+) below reorder level$/i, (m) => 'Products ' + m[1] + ' · Stock අඩු ' + m[2]],
    [/^(\d+) need a restock$/i, (m) => 'Stock ගන්න ඕන Products ' + m[1] + 'ක්'],
    [/^across (\d+) suppliers$/i, (m) => 'Suppliers ' + m[1] + ' දෙනෙක්ගේ'],
    [/^(\d+) accounts · maximum (\d+) users$/i, (m) => 'Accounts ' + m[1] + ' · උපරිම Users ' + m[2]],
    [/^(\d+)% margin$/i, (m) => 'Profit ' + m[1] + '%'],
    [/^(\d+) lines · (\d+) (\w+)$/i, (m) => 'Lines ' + m[1] + ' · ' + m[2] + ' ' + m[3]],
    [/^updated (.+)$/i, (m) => 'Update කළේ ' + m[1]],
    [/^data refreshed at (.+)$/i, (m) => 'Data Refresh කළේ ' + m[1]]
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
