export default {
  key: 'python',
  language: 'python',
  accent: 'from-yellow-400 to-amber-600',
  title: { en: 'Python', ar: 'بايثون' },
  tagline: {
    en: 'From your first line to data structures, files, classes and tested algorithms.',
    ar: 'من أول سطر إلى هياكل البيانات والملفات والكائنات والخوارزميات المُختبرة.',
  },
  levels: [
    {
      key: 'beginner',
      title: { en: 'Beginner', ar: 'مبتدئ' },
      summary: { en: 'Syntax, values and decisions.', ar: 'الصيغة والقيم والقرارات.' },
      modules: [
        {
          key: 'py-m1',
          title: { en: 'Values and control flow', ar: 'القيم والتحكم في المسار' },
          theory: {
            en: 'Python runs top to bottom and reads almost like English. Indentation defines blocks, so structure is visible at a glance. This module builds the vocabulary every later lesson depends on.',
            ar: 'بايثون تُنفّذ من أعلى لأسفل وتُقرأ كالإنجليزية تقريباً. الإزاحة تحدد الكتل، فيظهر التركيب بوضوح. هذه الوحدة تبني المفردات التي تعتمد عليها كل الدروس التالية.',
          },
          lessons: [
            {
              id: 'py-b1-l1', minutes: 20,
              title: { en: 'Types: int, float, str, bool', ar: 'الأنواع: int وfloat وstr وbool' },
              objectives: { en: ['Identify the four core types', 'Convert between them safely'], ar: ['التمييز بين الأنواع الأساسية الأربعة', 'التحويل بينها بأمان'] },
              body: {
                en: `Every value has a type, and the type decides which operations are allowed. \`5\` is an int, \`5.0\` a float, \`"5"\` a str and \`True\` a bool.

**Why it matters**
- \`"5" + "5"\` gives \`"55"\` — text joins.
- \`5 + 5\` gives \`10\` — numbers add.
- \`int()\`, \`float()\`, \`str()\` convert deliberately.`,
                ar: `لكل قيمة نوع، والنوع يحدد العمليات المسموحة. \`5\` عدد صحيح، \`5.0\` عدد عشري، \`"5"\` نص، \`True\` قيمة منطقية.

**لماذا يهم**
- \`"5" + "5"\` يعطي \`"55"\` لأن النص يُلصق.
- \`5 + 5\` يعطي \`10\` لأن الأرقام تُجمع.
- \`int()\` و\`float()\` و\`str()\` تحوّل بوعي.`,
              },
              example: { code: 'print("5" + "5")\nprint(5 + 5)\nprint(int("5") + 5)', output: '55\n10\n10' },
              mistakes: { en: 'Adding text to a number raises TypeError — convert first.', ar: 'جمع نص مع رقم يرفع TypeError، لذا حوّل أولاً.' },
              video: 'python data types int float str bool',
            },
            {
              id: 'py-b1-l2', minutes: 20,
              title: { en: 'Strings and f-strings', ar: 'النصوص وf-strings' },
              objectives: { en: ['Build text from values', 'Change case and strip spaces'], ar: ['بناء نص من قيم', 'تغيير حالة الأحرف وحذف المسافات'] },
              body: {
                en: 'f-strings interpolate values directly: `f"score {score}"`. Strings are immutable, so `strip()` and `upper()` return a new string instead of editing the original.',
                ar: 'f-strings تدمج القيم مباشرة: \`f"score {score}"\`. النصوص غير قابلة للتعديل، لذا \`strip()\` و\`upper()\` تعيدان نصاً جديداً ولا تعدّلان الأصلي.',
              },
              example: { code: 'name = "  ada "\nprint(f"Hi {name.strip().title()}!")', output: 'Hi Ada!' },
              mistakes: { en: 'Calling `name.strip()` without using the result leaves the text unchanged.', ar: 'استدعاء \`name.strip()\` دون استخدام الناتج يترك النص كما هو.' },
              video: 'python f strings tutorial',
            },
            {
              id: 'py-b1-l3', minutes: 25,
              title: { en: 'if / elif / else', ar: 'if / elif / else' },
              objectives: { en: ['Chain several conditions', 'Order conditions correctly'], ar: ['تسلسل عدة شروط', 'ترتيب الشروط بشكل صحيح'] },
              body: {
                en: 'Conditions are checked in order and the first true branch wins. Put the most specific test first, otherwise a broad test swallows the cases below it.',
                ar: 'الشروط تُفحص بالترتيب وأول فرع صحيح يُنفّذ. ابدأ بالشرط الأكثر تحديداً، وإلا فسيبتلع الشرط العام الحالات التي بعده.',
              },
              example: { code: 'mark = 85\nif mark >= 90:\n    print("A")\nelif mark >= 80:\n    print("B")\nelse:\n    print("C")', output: 'B' },
              mistakes: { en: 'Testing `mark >= 80` before `>= 90` makes the A grade unreachable.', ar: 'فحص \`mark >= 80\` قبل \`>= 90\` يجعل تقدير A غير قابل للوصول.' },
              video: 'python elif order of conditions',
            },
          ],
          quiz: [
            { q: { en: 'What is `"3" * 2`?', ar: 'ما ناتج \`"3" * 2\`؟' }, o: [['6', '6'], ['33', '33'], ['error', 'خطأ']], a: 1, e: { en: 'Multiplying text repeats it.', ar: 'ضرب النص يكرره.' } },
            { q: { en: 'Which is a float?', ar: 'أي القيم عدد عشري؟' }, o: [['7', '7'], ['7.0', '7.0'], ['"7"', '"7"']], a: 1, e: { en: 'The decimal point makes it a float.', ar: 'الفاصلة العشرية تجعله float.' } },
          ],
          problems: ['py-p1', 'py-p2'],
        },
      ],
    },
    {
      key: 'elementary',
      title: { en: 'Elementary', ar: 'أساسي' },
      summary: { en: 'Loops and collections.', ar: 'الحلقات والمجموعات.' },
      modules: [
        {
          key: 'py-m2',
          title: { en: 'Lists, tuples and loops', ar: 'القوائم والصفوف والحلقات' },
          theory: {
            en: 'Lists are ordered and changeable; tuples are ordered and fixed. Choosing the right container documents your intent and prevents accidental edits.',
            ar: 'القوائم مرتّبة وقابلة للتعديل، والصفوف مرتّبة وثابتة. اختيار الحاوية الصحيحة يوثّق نيتك ويمنع التعديل العرضي.',
          },
          lessons: [
            {
              id: 'py-b2-l1', minutes: 25,
              title: { en: 'List operations and slicing', ar: 'عمليات القوائم والتقطيع' },
              objectives: { en: ['Slice a range of items', 'Mutate a list in place'], ar: ['تقطيع نطاق من العناصر', 'تعديل القائمة في مكانها'] },
              body: {
                en: '`a[start:stop]` takes items up to but not including `stop`; `a[::-1]` reverses. Slicing copies, while `sort()` and `append()` modify the original list.',
                ar: '\`a[start:stop]\` يأخذ العناصر حتى قبل \`stop\`، و\`a[::-1]\` يعكسها. التقطيع ينسخ، بينما \`sort()\` و\`append()\` تعدّلان القائمة الأصلية.',
              },
              example: { code: 'a = [3, 1, 2]\na.sort()\nprint(a, a[::-1])', output: '[1, 2, 3] [3, 2, 1]' },
              mistakes: { en: 'Using a slice when you meant to mutate (or the reverse) causes silent bugs.', ar: 'استخدام التقطيع عند إرادة التعديل (أو العكس) يسبب أخطاء صامتة.' },
              video: 'python list slicing sort tutorial',
            },
            {
              id: 'py-b2-l2', minutes: 25,
              title: { en: 'Looping with enumerate and zip', ar: 'التكرار باستخدام enumerate وzip' },
              objectives: { en: ['Get index and value together', 'Walk two lists in parallel'], ar: ['الحصول على الفهرس والقيمة معاً', 'المرور على قائمتين بالتوازي'] },
              body: {
                en: '`enumerate` gives `(index, value)` pairs; `zip` pairs items from two lists and stops at the shorter one. Both replace error-prone index arithmetic.',
                ar: '\`enumerate\` يعطي أزواج (الفهرس، القيمة)، و\`zip\` يقرن عناصر قائمتين ويتوقف عند الأقصر. كلاهما يغني عن حسابات الفهارس المعرّضة للخطأ.',
              },
              example: { code: 'for i, name in enumerate(["a", "b"]):\n    print(i, name)', output: '0 a\n1 b' },
              mistakes: { en: 'Using `zip` on lists of different lengths silently drops the extras.', ar: 'استخدام \`zip\` مع قوائم مختلفة الطول يُسقط العناصر الزائدة دون تنبيه.' },
              video: 'python enumerate zip loop',
            },
            {
              id: 'py-b2-l3', minutes: 30,
              title: { en: 'Comprehensions', ar: 'الاشتقاقات' },
              objectives: { en: ['Build a list in one expression', 'Filter while transforming'], ar: ['بناء قائمة في تعبير واحد', 'التصفية أثناء التحويل'] },
              body: {
                en: '`[f(x) for x in items if cond]` converts a loop plus append into one readable line. Keep them short: if it needs two `for` clauses, write the loop.',
                ar: '\`[f(x) for x in items if cond]\` تحوّل حلقة مع append إلى سطر مقروء. أبقِها قصيرة: إن احتجت شرطي \`for\` فاكتب الحلقة العادية.',
              },
              example: { code: 'nums = [1, 2, 3, 4]\nprint([n * n for n in nums if n % 2 == 0])', output: '[4, 16]' },
              mistakes: { en: 'Over-nesting comprehensions makes them harder to read than the loop.', ar: 'الإفراط في تداخل الاشتقاقات يجعلها أصعب قراءة من الحلقة.' },
              video: 'python list comprehension explained',
            },
          ],
          quiz: [
            { q: { en: 'What is `[1,2,3][1:]`?', ar: 'ما ناتج \`[1,2,3][1:]\`؟' }, o: [['[1]', '[1]'], ['[2, 3]', '[2, 3]'], '[1, 2]'], a: 1, e: { en: 'It skips index 0 and copies the rest.', ar: 'يتجاوز الفهرس 0 وينسخ الباقي.' } },
            { q: { en: 'Tuples are…', ar: 'الصفوف (tuples)…' }, o: [['immutable', 'غير قابلة للتعديل'], ['unordered', 'غير مرتّبة'], ['numeric only', 'رقمية فقط']], a: 0, e: { en: 'They cannot be changed after creation.', ar: 'لا يمكن تغييرها بعد الإنشاء.' } },
          ],
          problems: ['py-p3', 'py-p4'],
        },
      ],
    },
    {
      key: 'intermediate',
      title: { en: 'Intermediate', ar: 'متوسط' },
      summary: { en: 'Functions, dictionaries and clean structure.', ar: 'الدوال والقواميس والتركيب النظيف.' },
      modules: [
        {
          key: 'py-m3',
          title: { en: 'Functions and mappings', ar: 'الدوال والخرائط' },
          theory: {
            en: 'A function is a contract: given these inputs, return this output. Defaults and keyword arguments make contracts flexible without duplicating code.',
            ar: 'الدالة عقد: أعطها هذه المدخلات، تُرجع هذا الناتج. القيم الافتراضية والمعاملات المسمّاة تجعل العقد مرناً دون تكرار الكود.',
          },
          lessons: [
            {
              id: 'py-b3-l1', minutes: 30,
              title: { en: 'Parameters, defaults, keywords', ar: 'المعاملات والقيم الافتراضية' },
              objectives: { en: ['Use default values', 'Call with keyword arguments'], ar: ['استخدام القيم الافتراضية', 'الاستدعاء بمعاملات مسمّاة'] },
              body: {
                en: 'Defaults must come after required parameters. Never use a mutable default like `[]` — it is created once and shared between calls.',
                ar: 'القيم الافتراضية تأتي بعد المعاملات المطلوبة. لا تستخدم قيمة افتراضية قابلة للتعديل مثل \`[]\` لأنها تُنشأ مرة واحدة وتُشارك بين الاستدعاءات.',
              },
              example: { code: 'def greet(name, greeting="Hello"):\n    return f"{greeting}, {name}"\nprint(greet("Ada", greeting="Hi"))', output: 'Hi, Ada' },
              mistakes: { en: '`def f(items=[])` accumulates values across calls.', ar: '\`def f(items=[])\` تُراكم القيم بين الاستدعاءات.' },
              video: 'python default arguments mutable trap',
            },
            {
              id: 'py-b3-l2', minutes: 30,
              title: { en: 'Dictionaries and nested data', ar: 'القواميس والبيانات المتداخلة' },
              objectives: { en: ['Read and update nested values', 'Iterate keys and values'], ar: ['قراءة القيم المتداخلة وتحديثها', 'التكرار على المفاتيح والقيم'] },
              body: {
                en: '`.items()` gives key/value pairs. For nested data, guard each level with `.get()` so a missing branch returns a default instead of crashing.',
                ar: '\`.items()\` يعطي أزواج المفتاح والقيمة. في البيانات المتداخلة احمِ كل مستوى بـ\`.get()\` ليعيد قيمة افتراضية بدل التعطل.',
              },
              example: { code: 'user = {"name": "Ada", "langs": ["py"]}\nprint(user["langs"][0], user.get("age", "n/a"))', output: 'py n/a' },
              mistakes: { en: 'Chained `["a"]["b"]` lookups explode on the first missing key.', ar: 'القراءة المتسلسلة \`["a"]["b"]\` تنهار عند أول مفتاح مفقود.' },
              video: 'python nested dictionaries get',
            },
            {
              id: 'py-b3-l3', minutes: 35,
              title: { en: 'Modules and the standard library', ar: 'الوحدات والمكتبة القياسية' },
              objectives: { en: ['Import and use a module', 'Use math and random'], ar: ['استيراد وحدة واستخدامها', 'استخدام math وrandom'] },
              body: {
                en: 'The standard library ships with Python. `import math` gives you `sqrt`, `floor` and constants; `random` gives reproducible randomness with `seed`.',
                ar: 'المكتبة القياسية تأتي مع بايثون. \`import math\` تمنحك \`sqrt\` و\`floor\` والثوابت، و\`random\` تمنحك عشوائية قابلة للتكرار باستخدام \`seed\`.',
              },
              example: { code: 'import math\nprint(math.floor(math.sqrt(17)))', output: '4' },
              mistakes: { en: '`from math import *` hides where names come from; import what you use.', ar: '\`from math import *\` يخفي مصدر الأسماء، استورد ما تحتاجه فقط.' },
              video: 'python standard library math random',
            },
          ],
          quiz: [
            { q: { en: 'Why is `def f(x=[])` risky?', ar: 'لماذا \`def f(x=[])\` خطر؟' }, o: [['syntax error', 'خطأ صيغة'], ['list shared between calls', 'القائمة مشتركة بين الاستدعاءات'], ['slower', 'أبطأ']], a: 1, e: { en: 'The default is created once.', ar: 'القيمة الافتراضية تُنشأ مرة واحدة.' } },
            { q: { en: 'Which returns 4 for 17?', ar: 'أي الدوال تعيد 4 للقيمة 17؟' }, o: [['math.ceil(math.sqrt(17))', 'math.ceil(math.sqrt(17))'], ['math.floor(math.sqrt(17))', 'math.floor(math.sqrt(17))'], ['math.round(17 / 4)', 'math.round(17/4)']], a: 1, e: { en: 'sqrt(17)≈4.12 → floor 4.', ar: 'جذر 17 ≈ 4.12 والجزء الصحيح 4.' } },
          ],
          problems: ['py-p5', 'py-p6'],
        },
      ],
    },
    {
      key: 'upper_intermediate',
      title: { en: 'Upper-Intermediate', ar: 'فوق المتوسط' },
      summary: { en: 'Classes, files and error handling.', ar: 'الكائنات والملفات ومعالجة الأخطاء.' },
      modules: [
        {
          key: 'py-m4',
          title: { en: 'Objects and persistence', ar: 'الكائنات والحفظ' },
          theory: {
            en: 'Classes bundle data with the behaviour that belongs to it. Once state lives in an object, reading and writing it to a file or JSON becomes a small, testable step.',
            ar: 'الفئات تجمع البيانات مع السلوك الخاص بها. عندما تعيش الحالة في كائن، تصبح قراءتها وكتابتها في ملف أو JSON خطوة صغيرة قابلة للاختبار.',
          },
          lessons: [
            {
              id: 'py-b4-l1', minutes: 35,
              title: { en: 'Classes and __init__', ar: 'الفئات و__init__' },
              objectives: { en: ['Define a class with state', 'Add a method that uses it'], ar: ['تعريف فئة بحالة', 'إضافة دالة تستخدمها'] },
              body: {
                en: '`__init__` runs when an object is created and `self` is the object itself. Methods read state through `self` instead of global variables.',
                ar: '\`__init__\` يعمل عند إنشاء الكائن، و\`self\` هو الكائن نفسه. الدوال تقرأ الحالة عبر \`self\` بدل المتغيرات العامة.',
              },
              example: { code: 'class Counter:\n    def __init__(self):\n        self.n = 0\n    def hit(self):\n        self.n += 1\n\nc = Counter()\nc.hit()\nc.hit()\nprint(c.n)', output: '2' },
              mistakes: { en: 'Forgetting `self` in the method signature breaks every call.', ar: 'نسيان \`self\` في تعريف الدالة يعطل كل استدعاء.' },
              video: 'python classes init self tutorial',
            },
            {
              id: 'py-b4-l2', minutes: 30,
              title: { en: 'Exceptions you can recover from', ar: 'استثناءات يمكن التعافي منها' },
              objectives: { en: ['Validate input with try/except', 'Raise your own error'], ar: ['التحقق من المدخلات بـ try/except', 'رفع خطأ خاص بك'] },
              body: {
                en: 'Catch only what you can handle. `raise ValueError("...")` documents a broken contract early instead of letting bad data travel deeper.',
                ar: 'التقط فقط ما تستطيع معالجته. \`raise ValueError("...")\` يوثّق خرق العقد مبكراً بدل ترك البيانات السيئة تنتقل أعمق.',
              },
              example: { code: 'def parse_age(text):\n    age = int(text)\n    if age < 0:\n        raise ValueError("age must be positive")\n    return age\nprint(parse_age("20"))', output: '20' },
              mistakes: { en: 'Swallowing every exception hides the bug and returns wrong data.', ar: 'ابتلاع كل الاستثناءات يخفي الخطأ ويعيد بيانات خاطئة.' },
              video: 'python raise custom exception',
            },
            {
              id: 'py-b4-l3', minutes: 35,
              title: { en: 'JSON and files', ar: 'JSON والملفات' },
              objectives: { en: ['Save a structure to JSON', 'Load it back unchanged'], ar: ['حفظ بنية في JSON', 'إعادة تحميلها كما هي'] },
              body: {
                en: '`json.dump` writes any dict/list; `json.load` restores it. Encoding must be set to utf-8 so Arabic text survives the round trip.',
                ar: '\`json.dump\` يكتب أي قاموس أو قائمة، و\`json.load\` يعيدها. يجب ضبط الترميز utf-8 حتى يبقى النص العربي سليماً.',
              },
              example: { code: 'import json\ns = json.dumps({"name": "أحمد"})\nprint(json.loads(s)["name"])', output: 'أحمد' },
              mistakes: { en: 'Writing with the default encoding corrupts non-English text on some systems.', ar: 'الكتابة بالترميز الافتراضي تفسد النصوص غير الإنجليزية في بعض الأنظمة.' },
              video: 'python json dump load utf-8',
            },
          ],
          quiz: [
            { q: { en: 'What does `self` refer to?', ar: 'إلى ماذا يشير \`self\`؟' }, o: [['the class', 'الفئة'], ['the current object', 'الكائن الحالي'], ['the module', 'الوحدة']], a: 1, e: { en: 'It is the instance the method was called on.', ar: 'هو الكائن الذي استُدعيت عليه الدالة.' } },
            { q: { en: 'Which pair converts to/from JSON text?', ar: 'أي زوج يحوّل من وإلى نص JSON؟' }, o: [['dumps / loads', 'dumps / loads'], ['write / read', 'write / read'], ['encode / decode', 'encode / decode']], a: 0, e: { en: 'dumps makes text, loads parses it.', ar: 'dumps ينتج نصاً وloads يقرأه.' } },
          ],
          problems: ['py-p7', 'py-p8'],
        },
      ],
    },
    {
      key: 'advanced',
      title: { en: 'Advanced', ar: 'متقدم' },
      summary: { en: 'Algorithms, generators and testing.', ar: 'الخوارزميات والمولدات والاختبار.' },
      modules: [
        {
          key: 'py-m5',
          title: { en: 'Efficient Python', ar: 'بايثون الفعّالة' },
          theory: {
            en: 'Advanced Python is about choosing the right structure: sets for membership, dicts for lookup, generators for streaming, and tests to prove behaviour survived a refactor.',
            ar: 'بايثون المتقدمة عن اختيار البنية الصحيحة: المجموعات للانتماء، والقواميس للبحث، والمولدات للتدفق، والاختبارات لإثبات أن السلوك لم يتغير بعد إعادة الهيكلة.',
          },
          lessons: [
            {
              id: 'py-b5-l1', minutes: 35,
              title: { en: 'Sets and complexity in practice', ar: 'المجموعات والتعقيد عملياً' },
              objectives: { en: ['Replace O(n) membership with O(1)', 'Remove duplicates'], ar: ['استبدال البحث الخطي ببحث فوري', 'حذف التكرار'] },
              body: {
                en: '`x in list` scans; `x in set` hashes. Converting a list to a set turns repeated lookups from linear to constant time — the most common real-world speedup.',
                ar: '\`x in list\` يفحص عنصراً عنصراً، أما \`x in set\` فيستخدم التجزئة. تحويل القائمة إلى مجموعة يجعل البحث ثابت الزمن، وهو أشهر تحسين عملي.',
              },
              example: { code: 'seen = [1, 2, 2, 3]\nprint(len(set(seen)))', output: '3' },
              mistakes: { en: 'Sets are unordered, so never rely on their positions.', ar: 'المجموعات غير مرتّبة، فلا تعتمد على ترتيبها.' },
              video: 'python set vs list performance',
            },
            {
              id: 'py-b5-l2', minutes: 35,
              title: { en: 'Generators and laziness', ar: 'المولدات والحساب الكسول' },
              objectives: { en: ['Yield values one at a time', 'Process data larger than memory'], ar: ['إنتاج القيم واحدة تلو الأخرى', 'معالجة بيانات أكبر من الذاكرة'] },
              body: {
                en: '`yield` produces values on demand instead of building a whole list. That keeps memory flat when reading a huge file line by line.',
                ar: '\`yield\` ينتج القيم عند الطلب بدل بناء قائمة كاملة. هذا يحافظ على استهلاك ذاكرة ثابت عند قراءة ملف ضخم سطراً بسطر.',
              },
              example: { code: 'def evens(limit):\n    for n in range(limit):\n        if n % 2 == 0:\n            yield n\nprint(list(evens(6)))', output: '[0, 2, 4]' },
              mistakes: { en: 'A generator can only be consumed once; wrap it in `list()` to reuse.', ar: 'المولد يُستهلك مرة واحدة فقط، حوّله بـ\`list()\` لإعادة استخدامه.' },
              video: 'python generators yield explained',
            },
            {
              id: 'py-b5-l3', minutes: 40,
              title: { en: 'Testing and refactoring safely', ar: 'الاختبار وإعادة الهيكلة بأمان' },
              objectives: { en: ['Write a first test', 'Change code while tests guard behaviour'], ar: ['كتابة أول اختبار', 'تعديل الكود والاختبارات تحمي السلوك'] },
              body: {
                en: 'A test is an executable expectation. `assert add(2, 3) == 5` fails loudly the moment behaviour changes, which is what makes refactoring safe.',
                ar: 'الاختبار توقّع قابل للتنفيذ. \`assert add(2, 3) == 5\` يفشل بوضوح لحظة تغيّر السلوك، وهذا ما يجعل إعادة الهيكلة آمنة.',
              },
              example: { code: 'def add(a, b):\n    return a + b\n\nassert add(2, 3) == 5\nprint("all tests passed")', output: 'all tests passed' },
              mistakes: { en: 'Testing only the happy path misses the bugs that reach production.', ar: 'اختبار الحالة السعيدة فقط يترك الأخطاء التي تصل للإنتاج.' },
              video: 'python assert unit testing basics',
            },
          ],
          quiz: [
            { q: { en: 'Which structure gives constant-time membership?', ar: 'أي بنية تعطي بحثاً ثابت الزمن؟' }, o: [['list', 'list'], ['set', 'set'], ['tuple', 'tuple']], a: 1, e: { en: 'Hashing makes lookups O(1).', ar: 'التجزئة تجعل البحث ثابت الزمن.' } },
            { q: { en: '`yield` turns a function into a…', ar: '\`yield\` يحوّل الدالة إلى…' }, o: [['generator', 'مولد'], ['coroutine only', 'كوروتين فقط'], ['class', 'فئة']], a: 0, e: { en: 'It produces a generator.', ar: 'ينتج مولداً (generator).' } },
          ],
          problems: ['py-p9', 'py-p10'],
        },
      ],
    },
  ],
};