export default {
  key: 'beginner',
  language: 'python',
  accent: 'from-emerald-500 to-teal-600',
  title: { en: 'Programming Foundations', ar: 'أساسيات البرمجة' },
  tagline: {
    en: 'Start from zero: how computers think, how to break a problem into steps, and how to write your first working programs.',
    ar: 'ابدأ من الصفر: كيف يفكر الكمبيوتر، وكيف تقسّم المشكلة إلى خطوات، وكيف تكتب أول برنامج يعمل فعلاً.',
  },
  levels: [
    {
      key: 'beginner',
      title: { en: 'Beginner', ar: 'مبتدئ' },
      summary: { en: 'What code is, how a program runs, and your first instructions.', ar: 'ما هو الكود، وكيف يعمل البرنامج، وأول أوامر تكتبها.' },
      modules: [
        {
          key: 'beg-m1',
          title: { en: 'Your first program', ar: 'برنامجك الأول' },
          theory: {
            en: 'A program is an ordered list of instructions a computer follows exactly. The computer has no common sense: it does not guess what you meant, so every step must be explicit and in the right order. Python is used here because it reads almost like English.',
            ar: 'البرنامج قائمة مرتّبة من الأوامر ينفّذها الكمبيوتر حرفياً. الكمبيوتر لا يخمّن ما تقصده، لذلك كل خطوة يجب أن تكون واضحة وفي الترتيب الصحيح. نستخدم بايثون هنا لأنها تُقرأ كالإنجليزية تقريباً.',
          },
          lessons: [
            {
              id: 'beg-b1-l1', minutes: 15,
              title: { en: 'What a program actually is', ar: 'ما هو البرنامج فعلاً' },
              objectives: {
                en: ['Explain the difference between code and output', 'Run a first program and read its result'],
                ar: ['توضيح الفرق بين الكود والناتج', 'تشغيل أول برنامج وقراءة نتيجته'],
              },
              body: {
                en: `Code is the text you write; output is what the machine prints after running it. \`print()\` sends a value to the screen.

**Key ideas**
- Instructions run top to bottom, one after another.
- Text inside quotes is *data*; \`print\` is the *action*.
- Nothing appears unless you ask for it.`,
                ar: `الكود هو النص الذي تكتبه، والناتج هو ما يطبعه الجهاز بعد التشغيل. الأمر \`print()\` يرسل القيمة إلى الشاشة.

**أفكار أساسية**
- الأوامر تُنفّذ من أعلى لأسفل بالترتيب.
- النص بين علامات التنصيص *بيانات*، و\`print\` هو *الفعل*.
- لا يظهر شيء على الشاشة إلا إذا طلبته.`,
              },
              example: {
                code: 'print("Hello, SAGITTARIUS!")\nprint(2 + 3)',
                output: 'Hello, SAGITTARIUS!\n5',
              },
              mistakes: { en: 'Forgetting the quotes turns text into an unknown name; Python stops with a NameError.', ar: 'نسيان علامات التنصيص يحوّل النص إلى اسم غير معروف فيتوقف بايثون بخطأ NameError.' },
              video: 'python print function first program beginner',
            },
            {
              id: 'beg-b1-l2', minutes: 20,
              title: { en: 'Variables: giving data a name', ar: 'المتغيرات: إعطاء البيانات اسماً' },
              objectives: {
                en: ['Store values in variables', 'Predict the output when a value changes'],
                ar: ['تخزين القيم في متغيرات', 'توقّع الناتج عند تغيّر القيمة'],
              },
              body: {
                en: `A variable is a labelled box. \`score = 10\` puts 10 in a box named \`score\`; using \`score\` later reads the box. Re-assigning replaces the content and the old value is lost.

**Rules**
- Names start with a letter or underscore, never a digit.
- Names are case-sensitive: \`Score\` and \`score\` differ.
- Assignment goes right to left.`,
                ar: `المتغير صندوق له اسم. \`score = 10\` تضع 10 في صندوق اسمه \`score\`، وعند استخدام \`score\` لاحقاً تُقرأ محتويات الصندوق. إعادة الإسناد تستبدل المحتوى وتضيع القيمة القديمة.

**قواعد**
- الاسم يبدأ بحرف أو شرطة سفلية، ولا يبدأ برقم.
- الأسماء حساسة لحالة الأحرف: \`Score\` و\`score\` مختلفان.
- الإسناد من اليمين إلى اليسار.`,
              },
              example: {
                code: 'score = 10\nscore = score + 5\nprint(score)',
                output: '15',
              },
              mistakes: { en: 'Writing `10 = score` reverses the direction — the left side must be a name.', ar: 'كتابة \`10 = score\` تعكس الاتجاه، فالطرف الأيسر يجب أن يكون اسماً.' },
              video: 'python variables explained beginner',
            },
            {
              id: 'beg-b1-l3', minutes: 25,
              title: { en: 'Decisions with if', ar: 'اتخاذ القرار باستخدام if' },
              objectives: {
                en: ['Write a condition that is true or false', 'Control which lines run'],
                ar: ['كتابة شرط يكون صحيحاً أو خاطئاً', 'التحكم في أي الأسطر تُنفّذ'],
              },
              body: {
                en: `\`if\` runs a block only when its condition is true. Indentation (four spaces) is what marks the block — it is part of the syntax, not decoration.

**Remember**
- \`==\` compares, \`=\` assigns.
- \`else\` covers every other case.
- Only one branch runs.`,
                ar: `\`if\` ينفّذ الكتلة فقط عندما يكون الشرط صحيحاً. الإزاحة (أربع مسافات) هي ما يحدد الكتلة، وهي جزء من الصيغة وليست تزييناً.

**تذكّر**
- \`==\` للمقارنة، و\`=\` للإسناد.
- \`else\` يغطي كل الحالات الأخرى.
- فرع واحد فقط يُنفّذ.`,
              },
              example: {
                code: 'age = 20\nif age >= 18:\n    print("adult")\nelse:\n    print("minor")',
                output: 'adult',
              },
              mistakes: { en: 'Mixing `=` and `==` inside the condition silently produces the wrong branch.', ar: 'الخلط بين \`=\` و\`==\` داخل الشرط يعطي فرعاً خاطئاً دون رسالة واضحة.' },
              video: 'python if else tutorial beginner',
            },
          ],
          quiz: [
            { q: { en: 'What does `print(3 * 4)` show?', ar: 'ماذا يظهر من \`print(3 * 4)\`؟' }, o: [['12', '12'], ['34', '34'], ['7', '7']], a: 0, e: { en: '`*` multiplies before printing.', ar: 'العلامة \`*\` تضرب قبل الطباعة.' } },
            { q: { en: 'Which name is invalid in Python?', ar: 'أي اسم غير صالح في بايثون؟' }, o: [['total_2', 'total_2'], ['2total', '2total'], ['_total', '_total']], a: 1, e: { en: 'A name cannot start with a digit.', ar: 'لا يمكن أن يبدأ الاسم برقم.' } },
          ],
          problems: ['beg-p1', 'beg-p2'],
        },
      ],
    },
    {
      key: 'elementary',
      title: { en: 'Elementary', ar: 'أساسي' },
      summary: { en: 'Loops, repetition and building small tools.', ar: 'الحلقات والتكرار وبناء أدوات صغيرة.' },
      modules: [
        {
          key: 'beg-m2',
          title: { en: 'Repetition and input', ar: 'التكرار والمدخلات' },
          theory: {
            en: 'Loops let one line do the work of a thousand. `for` repeats a known number of times, `while` repeats until a condition breaks. Reading input makes a program interactive instead of fixed.',
            ar: 'الحلقات تجعل سطراً واحداً يقوم بعمل ألف سطر. \`for\` تكرر عدداً معلوماً من المرات، و\`while\` تكرر حتى يتوقف الشرط. قراءة المدخلات تجعل البرنامج تفاعلياً بدل أن يكون ثابتاً.',
          },
          lessons: [
            {
              id: 'beg-b2-l1', minutes: 25,
              title: { en: 'for loops and ranges', ar: 'حلقات for والنطاقات' },
              objectives: { en: ['Repeat work a fixed number of times', 'Trace a loop by hand'], ar: ['تكرار العمل عدداً محدداً من المرات', 'تتبّع الحلقة يدوياً'] },
              body: {
                en: '`range(1, 5)` produces 1, 2, 3, 4 — the end value is excluded. The loop variable takes each value in turn, so anything computed inside the block is recomputed every round.',
                ar: '\`range(1, 5)\` ينتج 1، 2، 3، 4 — القيمة الأخيرة غير مشمولة. متغير الحلقة يأخذ كل قيمة بالترتيب، لذلك أي حساب داخل الكتلة يتكرر كل دورة.',
              },
              example: { code: 'total = 0\nfor n in range(1, 5):\n    total += n\nprint(total)', output: '10' },
              mistakes: { en: 'Forgetting that the end value is excluded gives a sum that is off by one term.', ar: 'نسيان أن القيمة الأخيرة غير مشمولة يعطي مجموعاً ناقصاً حَدّاً واحداً.' },
              video: 'python for loop range tutorial',
            },
            {
              id: 'beg-b2-l2', minutes: 25,
              title: { en: 'while loops and stopping safely', ar: 'حلقات while والتوقف بأمان' },
              objectives: { en: ['Repeat until a condition changes', 'Avoid infinite loops'], ar: ['التكرار حتى يتغير الشرط', 'تجنّب الحلقات اللانهائية'] },
              body: {
                en: '`while` checks the condition before each round. Something inside the block must move the condition toward false, otherwise the loop never ends. A counter is the simplest guarantee.',
                ar: '\`while\` يفحص الشرط قبل كل دورة. يجب أن يغيّر شيء داخل الكتلة الشرط حتى يصبح غير صحيح، وإلا فلن تنتهي الحلقة. العدّاد هو أبسط ضمان.',
              },
              example: { code: 'n = 3\nwhile n > 0:\n    print(n)\n    n -= 1', output: '3\n2\n1' },
              mistakes: { en: 'Never updating the counter is the classic infinite loop.', ar: 'عدم تحديث العدّاد هو السبب الكلاسيكي للحلقة اللانهائية.' },
              video: 'python while loop explained',
            },
            {
              id: 'beg-b2-l3', minutes: 30,
              title: { en: 'Reading user input', ar: 'قراءة مدخلات المستخدم' },
              objectives: { en: ['Read a value typed by the user', 'Convert text to a number'], ar: ['قراءة قيمة يكتبها المستخدم', 'تحويل النص إلى رقم'] },
              body: {
                en: '`input()` always returns text. Arithmetic on text fails, so wrap it: `int(input())` for whole numbers, `float()` for decimals. Reading first, converting second, keeps the intent clear.',
                ar: '\`input()\` يعيد نصاً دائماً. العمليات الحسابية على النص تفشل، لذا حوّله: \`int(input())\` للأعداد الصحيحة و\`float()\` للكسور. اقرأ أولاً ثم حوّل، ليكون الكود واضحاً.',
              },
              example: { code: 'a = int(input())\nb = int(input())\nprint(a + b)', output: 'input 4 and 6 → 10' },
              mistakes: { en: 'Comparing text `"10"` with number 10 is false in many languages; convert before comparing.', ar: 'مقارنة النص \`"10"\` بالرقم 10 تكون خاطئة في لغات كثيرة، لذا حوّل قبل المقارنة.' },
              video: 'python input function int conversion',
            },
          ],
          quiz: [
            { q: { en: 'How many times does `for i in range(3)` run?', ar: 'كم مرة تعمل \`for i in range(3)\`?' }, o: [['3', '3'], ['4', '4'], ['2', '2']], a: 0, e: { en: 'It runs for 0, 1 and 2.', ar: 'تعمل للقيم 0 و1 و2.' } },
            { q: { en: 'What does `input()` return?', ar: 'ماذا يعيد \`input()\`؟' }, o: [['text', 'نصاً'], ['a number', 'رقماً'], ['a boolean', 'قيمة منطقية']], a: 0, e: { en: 'Always text; convert it yourself.', ar: 'نصاً دائماً، وحوّله بنفسك.' } },
          ],
          problems: ['beg-p3', 'beg-p4'],
        },
      ],
    },
    {
      key: 'intermediate',
      title: { en: 'Intermediate', ar: 'متوسط' },
      summary: { en: 'Collections, functions and organising real logic.', ar: 'المجموعات والدوال وتنظيم المنطق الحقيقي.' },
      modules: [
        {
          key: 'beg-m3',
          title: { en: 'Lists and functions', ar: 'القوائم والدوال' },
          theory: {
            en: 'Lists hold many values under one name and keep their order. Functions name a block of work so you can reuse it without copying. Together they turn short scripts into programs you can maintain.',
            ar: 'القوائم تحمل قيماً كثيرة تحت اسم واحد وتحافظ على ترتيبها. الدوال تسمّي كتلة من العمل لتستخدمها دون نسخ. معاً تحوّلان السكربتات القصيرة إلى برامج قابلة للصيانة.',
          },
          lessons: [
            {
              id: 'beg-b3-l1', minutes: 25,
              title: { en: 'Lists: many values, one name', ar: 'القوائم: قيم كثيرة باسم واحد' },
              objectives: { en: ['Create and index a list', 'Add and remove items'], ar: ['إنشاء قائمة والوصول بعنصرها', 'إضافة وحذف العناصر'] },
              body: {
                en: 'Indexes start at 0, so the first item is `items[0]` and the last is `items[-1]`. `append` adds to the end, `remove` deletes by value. `len()` tells you how many values are stored.',
                ar: 'الفهارس تبدأ من 0، فأول عنصر \`items[0]\` وآخر عنصر \`items[-1]\`. \`append\` تضيف في النهاية و\`remove\` تحذف بالقيمة. \`len()\` تخبرك بعدد العناصر.',
              },
              example: { code: 'items = ["a", "b"]\nitems.append("c")\nprint(items[0], len(items))', output: 'a 3' },
              mistakes: { en: 'Reading index 1 as "the first item" is the most common off-by-one error.', ar: 'اعتبار الفهرس 1 هو العنصر الأول هو أشهر خطأ في العدّ.' },
              video: 'python lists tutorial indexing append',
            },
            {
              id: 'beg-b3-l2', minutes: 30,
              title: { en: 'Writing your own functions', ar: 'كتابة الدوال الخاصة بك' },
              objectives: { en: ['Define a function with parameters', 'Return a value and reuse it'], ar: ['تعريف دالة بمعاملات', 'إرجاع قيمة وإعادة استخدامها'] },
              body: {
                en: '`def` names a block. Parameters are inputs, `return` sends a result back. A function that returns can be tested and combined; one that only prints cannot.',
                ar: '\`def\` يسمّي كتلة. المعاملات هي المدخلات، و\`return\` يعيد النتيجة. الدالة التي تُرجع قيمة يمكن اختبارها ودمجها، أما التي تطبع فقط فلا.',
              },
              example: { code: 'def area(w, h):\n    return w * h\n\nprint(area(3, 4))', output: '12' },
              mistakes: { en: 'Printing instead of returning gives `None` when the caller needs the value.', ar: 'الطباعة بدل الإرجاع تعطي \`None\` عندما يحتاج المستدعي القيمة.' },
              video: 'python functions def return beginner',
            },
            {
              id: 'beg-b3-l3', minutes: 35,
              title: { en: 'Combining loops with functions', ar: 'دمج الحلقات مع الدوال' },
              objectives: { en: ['Process every item of a list', 'Keep one responsibility per function'], ar: ['معالجة كل عنصر في قائمة', 'مسؤولية واحدة لكل دالة'] },
              body: {
                en: 'A useful pattern: one function answers a question about a single value, another loops over the list and calls it. Small functions are easier to debug because each has one job.',
                ar: 'نمط مفيد: دالة تجيب عن سؤال حول قيمة واحدة، وأخرى تمر على القائمة وتستدعيها. الدوال الصغيرة أسهل في التصحيح لأن لكل منها مهمة واحدة.',
              },
              example: { code: 'def is_even(n):\n    return n % 2 == 0\n\nnums = [1, 2, 3, 4]\nprint([n for n in nums if is_even(n)])', output: '[2, 4]' },
              mistakes: { en: 'Re-implementing the check inside the loop instead of calling the function duplicates logic.', ar: 'إعادة كتابة الفحص داخل الحلقة بدل استدعاء الدالة تكرر المنطق.' },
              video: 'python functions and loops combine example',
            },
          ],
          quiz: [
            { q: { en: 'What is `[10, 20, 30][1]`?', ar: 'ما ناتج \`[10, 20, 30][1]\`؟' }, o: [['10', '10'], ['20', '20'], ['30', '30']], a: 1, e: { en: 'Index 1 is the second value.', ar: 'الفهرس 1 هو القيمة الثانية.' } },
            { q: { en: 'Which keyword sends a result back from a function?', ar: 'أي كلمة تعيد النتيجة من الدالة؟' }, o: [['print', 'print'], ['return', 'return'], ['yield', 'yield']], a: 1, e: { en: '`return` hands the value to the caller.', ar: '\`return\` يعطي القيمة للمستدعي.' } },
          ],
          problems: ['beg-p5', 'beg-p6'],
        },
      ],
    },
    {
      key: 'upper_intermediate',
      title: { en: 'Upper-Intermediate', ar: 'فوق المتوسط' },
      summary: { en: 'Files, error handling and thinking about data.', ar: 'الملفات ومعالجة الأخطاء والتفكير في البيانات.' },
      modules: [
        {
          key: 'beg-m4',
          title: { en: 'Real data and real failures', ar: 'بيانات حقيقية وأخطاء حقيقية' },
          theory: {
            en: 'Real programs read files, meet bad input and crash. Good code expects failure: it validates input, handles errors deliberately, and never trusts data just because it arrived.',
            ar: 'البرامج الحقيقية تقرأ ملفات وتقابل مدخلات خاطئة وتتعطل. الكود الجيد يتوقع الفشل: يتحقق من المدخلات ويعالج الأخطاء بوعي ولا يثق في البيانات لمجرد وصولها.',
          },
          lessons: [
            {
              id: 'beg-b4-l1', minutes: 30,
              title: { en: 'Reading and writing files', ar: 'قراءة الملفات وكتابتها' },
              objectives: { en: ['Open a file safely', 'Read lines and write results'], ar: ['فتح ملف بأمان', 'قراءة الأسطر وكتابة النتائج'] },
              body: {
                en: '`with open(path) as f` closes the file even if an error happens. Iterating a file gives its lines; strip the trailing newline before comparing text.',
                ar: '\`with open(path) as f\` يغلق الملف حتى لو حدث خطأ. التكرار على الملف يعطيك الأسطر، احذف سطر جديد النهائي قبل مقارنة النص.',
              },
              example: { code: 'with open("scores.txt", "w") as f:\n    f.write("10\\n20\\n")\n\nwith open("scores.txt") as f:\n    total = sum(int(x) for x in f)\nprint(total)', output: '30' },
              mistakes: { en: 'Forgetting to close a file leaks handles and can lose buffered writes.', ar: 'نسيان إغلاق الملف يسرّب الموارد وقد يفقد البيانات المكتوبة.' },
              video: 'python file read write with open',
            },
            {
              id: 'beg-b4-l2', minutes: 30,
              title: { en: 'Handling errors with try', ar: 'معالجة الأخطاء باستخدام try' },
              objectives: { en: ['Catch a specific exception', 'Keep the program alive after bad input'], ar: ['التقاط استثناء محدد', 'إبقاء البرنامج يعمل بعد مدخل خاطئ'] },
              body: {
                en: '`try/except` lets you respond to a failure instead of dying. Catch the narrowest exception you can name, and always tell the user what happened in words they understand.',
                ar: '\`try/except\` يتيح لك التعامل مع الفشل بدل التوقف. التقط أضيق استثناء تعرفه، واشرح للمستخدم ما حدث بكلمات مفهومة.',
              },
              example: { code: 'try:\n    print(int("abc"))\nexcept ValueError:\n    print("please enter a number")', output: 'please enter a number' },
              mistakes: { en: 'A bare `except:` hides real bugs, including typos in your own code.', ar: '\`except:\` بدون تحديد يخفي أخطاء حقيقية، حتى الأخطاء الكتابية في كودك.' },
              video: 'python try except exception handling',
            },
            {
              id: 'beg-b4-l3', minutes: 35,
              title: { en: 'Dictionaries and counting', ar: 'القواميس والعدّ' },
              objectives: { en: ['Map keys to values', 'Count occurrences of data'], ar: ['ربط المفاتيح بالقيم', 'عدّ تكرار البيانات'] },
              body: {
                en: 'A dictionary stores lookups by key in constant time. `get(key, 0)` gives a safe default, which makes counting a one-liner pattern you will use constantly.',
                ar: 'القاموس يخزّن القيم بمفتاح وتكون القراءة سريعة. \`get(key, 0)\` يعطي قيمة افتراضية آمنة، وهذا يجعل العدّ نمطاً من سطر واحد تستخدمه دائماً.',
              },
              example: { code: 'text = "aab"\ncounts = {}\nfor ch in text:\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts)', output: "{'a': 2, 'b': 1}" },
              mistakes: { en: 'Reading a missing key with `d[k]` raises KeyError; use `get` when the key may be new.', ar: 'قراءة مفتاح غير موجود بـ\`d[k]\` ترفع KeyError، استخدم \`get\` عندما يكون المفتاح جديداً.' },
              video: 'python dictionary counting frequency',
            },
          ],
          quiz: [
            { q: { en: 'Which block guarantees a file gets closed?', ar: 'أي كتلة تضمن إغلاق الملف؟' }, o: [['if', 'if'], ['with', 'with'], ['for', 'for']], a: 1, e: { en: '`with` closes it even on error.', ar: '\`with\` تغلقه حتى عند حدوث خطأ.' } },
            { q: { en: 'Which exception does `int("x")` raise?', ar: 'أي استثناء يرفعه \`int("x")\`؟' }, o: [['ValueError', 'ValueError'], ['TypeError', 'TypeError'], ['NameError', 'NameError']], a: 0, e: { en: 'The text is the wrong value, not the wrong type.', ar: 'القيمة غير صالحة وليست نوعاً خاطئاً.' } },
          ],
          problems: ['beg-p7', 'beg-p8'],
        },
      ],
    },
    {
      key: 'advanced',
      title: { en: 'Advanced', ar: 'متقدم' },
      summary: { en: 'Algorithms, complexity and building something complete.', ar: 'الخوارزميات والتعقيد وبناء شيء متكامل.' },
      modules: [
        {
          key: 'beg-m5',
          title: { en: 'Algorithms and complexity', ar: 'الخوارزميات والتعقيد' },
          theory: {
            en: 'Two correct programs can differ by a factor of a million. Big-O tells you how work grows with input size, so you can choose an approach before you optimise blindly.',
            ar: 'برنامجان صحيحان قد يختلفان بمليون مرة في السرعة. Big-O يوضح كيف ينمو العمل مع حجم المدخلات، لتختار الطريقة قبل أن تحسّن عشوائياً.',
          },
          lessons: [
            {
              id: 'beg-b5-l1', minutes: 30,
              title: { en: 'Measuring work, not seconds', ar: 'قياس العمل لا الثواني' },
              objectives: { en: ['Recognise O(n) and O(n²) loops', 'Predict which version is faster'], ar: ['تمييز حلقات O(n) و O(n²)', 'توقّع أي إصدار أسرع'] },
              body: {
                en: 'Seconds depend on the machine; growth depends on the algorithm. A single loop over n items is O(n). A loop inside a loop is O(n²) and becomes unusable quickly as n grows.',
                ar: 'الثواني تعتمد على الجهاز، أما النمو فيعتمد على الخوارزمية. حلقة واحدة على n عنصراً هي O(n)، وحلقة داخل حلقة O(n²) وتصبح غير عملية سريعاً مع زيادة n.',
              },
              example: { code: 'n = 5\npairs = 0\nfor i in range(n):\n    for j in range(n):\n        pairs += 1\nprint(pairs)', output: '25' },
              mistakes: { en: 'Optimising constants while keeping an O(n²) shape misses the real cost.', ar: 'تحسين الثوابت مع الإبقاء على O(n²) يفوّت التكلفة الحقيقية.' },
              video: 'big o notation explained beginners',
            },
            {
              id: 'beg-b5-l2', minutes: 35,
              title: { en: 'Searching and sorting ideas', ar: 'أفكار البحث والترتيب' },
              objectives: { en: ['Compare linear and binary search', 'Know when sorting first pays off'], ar: ['مقارنة البحث الخطي والثنائي', 'معرفة متى يفيد الترتيب أولاً'] },
              body: {
                en: 'Linear search checks every item: simple, O(n). Binary search halves the range each step: O(log n), but only works on sorted data. Sorting once can make thousands of lookups cheap.',
                ar: 'البحث الخطي يفحص كل عنصر: بسيط لكنه O(n). البحث الثنائي ينصّف النطاق كل خطوة: O(log n)، لكنه يعمل على بيانات مرتّبة فقط. الترتيب مرة واحدة يجعل آلاف البحث رخيصة.',
              },
              example: { code: 'def bsearch(a, target):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == target: return mid\n        if a[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1\n\nprint(bsearch([1, 3, 5, 7], 7))', output: '3' },
              mistakes: { en: 'Using binary search on unsorted data returns wrong answers without any error.', ar: 'استخدام البحث الثنائي على بيانات غير مرتبة يعطي نتائج خاطئة دون أي رسالة.' },
              video: 'binary search algorithm explained',
            },
            {
              id: 'beg-b5-l3', minutes: 40,
              title: { en: 'Shipping a small complete program', ar: 'تسليم برنامج صغير متكامل' },
              objectives: { en: ['Plan input, process, output', 'Test edge cases before sharing'], ar: ['تخطيط المدخلات والمعالجة والمخرجات', 'اختبار الحالات الحدّية قبل المشاركة'] },
              body: {
                en: 'Every finished tool has three parts: read input, transform it, print a clear result. Before sharing, test empty input, one item, and the largest case you expect.',
                ar: 'كل أداة مكتملة لها ثلاثة أجزاء: قراءة المدخل، تحويله، وطباعة نتيجة واضحة. قبل المشاركة اختبر المدخل الفارغ وعنصراً واحداً وأكبر حالة متوقعة.',
              },
              example: { code: 'def summarise(values):\n    return f"{len(values)} values, max {max(values)}"\n\nprint(summarise([4, 9, 1]))', output: '3 values, max 9' },
              mistakes: { en: 'Skipping the empty case makes the program crash on the first real user.', ar: 'تجاهل الحالة الفارغة يجعل البرنامج يتعطل مع أول مستخدم حقيقي.' },
              video: 'how to structure a small python program',
            },
          ],
          quiz: [
            { q: { en: 'Which growth is fastest for large n?', ar: 'أي نمو أسرع عند n كبيرة؟' }, o: [['O(n)', 'O(n)'], ['O(n²)', 'O(n²)'], ['O(log n)', 'O(log n)']], a: 1, e: { en: 'Quadratic work dominates.', ar: 'العمل التربيعي هو الأكبر.' } },
            { q: { en: 'Binary search requires data that is…', ar: 'البحث الثنائي يتطلب بيانات…' }, o: [['sorted', 'مرتّبة'], ['unique', 'فريدة'], ['numeric', 'رقمية']], a: 0, e: { en: 'Only sorted order lets you discard half.', ar: 'الترتيب وحده يسمح باستبعاد النصف.' } },
          ],
          problems: ['beg-p9', 'beg-p10'],
        },
      ],
    },
  ],
};