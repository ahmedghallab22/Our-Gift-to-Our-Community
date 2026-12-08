/**
 * رابط Google Apps Script Web App بعد النشر (يرجى استبداله بالرابط الفعلي من Google Apps Script)
 * راجع ملف README.md و Code.gs لخطوات التفعيل.
 */
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbycfJQGA7lghvUmw53Yj18GgNnTSIUZICDUbfe7PONKzFJnJsKHZJUlBrEz9M1B4p4ETQ/exec';

const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_CV_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'];

/**
 * بيانات الفرص الوظيفية الـ 11 المتاحة في مبادرة "مننا لأهلنا" — قرية نهطاي (تراك التمكين الاقتصادي - YLY)
 * ملاحظة: هذه البيانات مخصصة للعرض العام للمتقدمين ولا تحتوي على أي أرقام أو بيانات تواصل داخلية لمسؤولي الموارد البشرية.
 */
const JOB_LISTINGS = [
  {
    id: 'buffalo-burger',
    company: 'بافلو برجر (Buffalo Burger)',
    sector: 'مطعم',
    category: 'مطاعم وضيافة',
    roles: ['عضو فريق مطعم'],
    location: 'المنصورة، الشرقية، طنطا'
  },
  {
    id: 'fathalla-market',
    company: 'فتح الله ماركت (Fathalla Market)',
    sector: 'بيع بالتجزئة',
    category: 'خدمات وتجزئة',
    roles: ['كاشير'],
    location: 'الشيخ زايد'
  },
  {
    id: 'aman',
    company: 'أمان (Aman)',
    sector: 'تمويل مشروعات – خدمات مالية ودفع إلكتروني',
    category: 'تمويل ومبيعات',
    roles: ['أخصائي تمويل مشروعات'],
    location: 'سمنود، زفتى، السنطة، سنباط، قطور، بسيون'
  },
  {
    id: 'craze-sweets',
    company: 'كريز للحلويات',
    sector: 'حلويات',
    category: 'خدمات وتجزئة',
    roles: ['جودة', 'كاشير', 'سيلز'],
    location: 'طنطا'
  },
  {
    id: 'tasaheel-halan',
    company: 'تساهيل حالًا (Tasaheel Halan)',
    sector: 'تمويل',
    category: 'تمويل ومبيعات',
    roles: ['أخصائي ائتمان', 'أخصائي تمويل استهلاكي', 'أخصائي استثمار', 'أخصائي جمعيات'],
    location: 'زفتى'
  },
  {
    id: 'tamweely',
    company: 'تمويلي (Tamweely)',
    sector: 'تمويل مشروعات – خدمات مالية ودفع إلكتروني',
    category: 'تمويل ومبيعات',
    roles: ['سيلز', 'مسؤول تمويل'],
    location: 'الغربية'
  },
  {
    id: 'kent',
    company: 'Kent',
    sector: 'تدريبات',
    category: 'تصميم وتكنولوجيا وتدريب',
    roles: ['AI Training', 'كوتشينج سكيلز', 'جرافيك ديزاين'],
    location: 'أول البحر'
  },
  {
    id: 'altadamon',
    company: 'مؤسسة التضامن للتمويل الأصغر',
    sector: 'السيدات – مشاريع صغيرة – توعية وتنمية',
    category: 'تمويل ومبيعات',
    roles: ['أخصائي تمويل ميداني ومكتبي'],
    location: 'طنطا (المعرض الرئيسي)، المحلة، زفتى'
  },
  {
    id: 'nagm-ai-hub',
    company: 'نجم (AI Hub)',
    sector: 'Software Industry',
    category: 'تصميم وتكنولوجيا وتدريب',
    roles: ['Graphic Design', 'Network Skills'],
    location: 'القاهرة، طنطا (محمد فريد)'
  },
  {
    id: 'americana',
    company: 'أمريكانا (Americana)',
    sector: 'مطاعم',
    category: 'مطاعم وضيافة',
    roles: ['عضو فريق مطعم'],
    location: 'القاهرة، المنصورة'
  },
  {
    id: 'bedayti',
    company: 'بدايتي (Bedayti)',
    sector: 'تمويل',
    category: 'تمويل ومبيعات',
    roles: ['إدارية (قليل)', 'ميدانية – مسؤول تمويل'],
    location: 'طنطا'
  }
];

(function () {
  'use strict';

  const state = {
    searchQuery: '',
    activeCategory: 'الكل',
    selectedJob: null,
    isSubmitting: false
  };

  // DOM Elements
  const jobsGrid = document.getElementById('jobsGrid');
  const emptyState = document.getElementById('emptyState');
  const resultsSummary = document.getElementById('resultsSummary');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const filterPills = Array.from(document.querySelectorAll('.filter-pill'));
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  // Application Modal Elements
  const applyModal = document.getElementById('applyModal');
  const closeApplyModalBtn = document.getElementById('closeApplyModalBtn');
  const cancelApplyBtn = document.getElementById('cancelApplyBtn');
  const applicationForm = document.getElementById('applicationForm');
  const applySuccessView = document.getElementById('applySuccessView');
  const successSummaryText = document.getElementById('successSummaryText');
  const successDoneBtn = document.getElementById('successDoneBtn');

  const companyInput = document.getElementById('companyInput');
  const roleSelect = document.getElementById('roleSelect');
  const roleReadonlyInput = document.getElementById('roleReadonlyInput');
  const fullNameAr = document.getElementById('fullNameAr');
  const fullNameEn = document.getElementById('fullNameEn');
  const phoneInput = document.getElementById('phoneInput');
  const altPhoneInput = document.getElementById('altPhoneInput');
  const ageInput = document.getElementById('ageInput');
  const educationInput = document.getElementById('educationInput');
  const locationInput = document.getElementById('locationInput');
  const experienceInput = document.getElementById('experienceInput');

  const cvFileInput = document.getElementById('cvFileInput');
  const fileUploadBox = document.getElementById('fileUploadBox');
  const fileUploadTitle = document.getElementById('fileUploadTitle');
  const cvRequiredStar = document.getElementById('cvRequiredStar');
  const noCvCheckbox = document.getElementById('noCvCheckbox');

  const formSubmitError = document.getElementById('formSubmitError');
  const submitApplyBtn = document.getElementById('submitApplyBtn');
  const submitBtnText = submitApplyBtn.querySelector('.btn-text');
  const submitSpinner = submitApplyBtn.querySelector('.spinner');

  // QR Modal Elements
  const qrModal = document.getElementById('qrModal');
  const openQrModalLink = document.getElementById('openQrModalLink');
  const closeQrModalBtn = document.getElementById('closeQrModalBtn');
  const qrUrlInput = document.getElementById('qrUrlInput');
  const regenerateQrBtn = document.getElementById('regenerateQrBtn');
  const qrCanvas = document.getElementById('qrCanvas');
  const downloadQrBtn = document.getElementById('downloadQrBtn');
  const downloadPureQrBtn = document.getElementById('downloadPureQrBtn');

  /* =========================================
     Helpers: Normalization & Escaping
     ========================================= */
  function normalizeArabicDigits(value) {
    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    return String(value || '').replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
  }

  function normalizeSearchText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[\u064B-\u065F]/g, '')
      .trim();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* =========================================
     Job Counts & Filtering
     ========================================= */
  function updateCategoryCounts() {
    const totalCompaniesEl = document.getElementById('totalCompaniesCount');
    const totalRolesEl = document.getElementById('totalRolesCount');
    if (totalCompaniesEl) totalCompaniesEl.textContent = String(JOB_LISTINGS.length);
    if (totalRolesEl) {
      const rolesTotal = JOB_LISTINGS.reduce((sum, job) => sum + job.roles.length, 0);
      totalRolesEl.textContent = String(rolesTotal);
    }

    filterPills.forEach((pill) => {
      const cat = pill.dataset.category;
      const countEl = pill.querySelector('.pill-count');
      if (!countEl) return;
      const count =
        cat === 'الكل'
          ? JOB_LISTINGS.length
          : JOB_LISTINGS.filter((j) => j.category === cat).length;
      countEl.textContent = String(count);
    });
  }

  function getFilteredJobs() {
    const q = normalizeSearchText(state.searchQuery);
    return JOB_LISTINGS.filter((job) => {
      const matchesCat = state.activeCategory === 'الكل' || job.category === state.activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;

      const haystack = normalizeSearchText(
        [job.company, job.sector, job.category, job.location, job.roles.join(' ')].join(' ')
      );
      return haystack.includes(q);
    });
  }

  function renderJobs() {
    const filtered = getFilteredJobs();
    resultsSummary.innerHTML = `عرض <strong>${filtered.length}</strong> من أصل <strong>${JOB_LISTINGS.length}</strong> فرصة متاحة`;

    if (filtered.length === 0) {
      jobsGrid.innerHTML = '';
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    jobsGrid.innerHTML = filtered
      .map((job) => {
        const isGoldSector =
          job.category === 'تمويل ومبيعات' || job.category === 'تصميم وتكنولوجيا وتدريب';
        const rolesHtml = job.roles
          .map((role) => `<span class="role-chip">${escapeHtml(role)}</span>`)
          .join('');

        return `
          <article class="job-card" data-job-id="${escapeHtml(job.id)}">
            <div class="job-card-top">
              <div class="job-card-badges">
                <span class="sector-badge ${isGoldSector ? 'sector-badge--gold' : ''}">
                  ${escapeHtml(job.sector)}
                </span>
                <span class="category-tag">${escapeHtml(job.category)}</span>
              </div>

              <h2 class="company-name">${escapeHtml(job.company)}</h2>

              <div class="roles-block">
                <span class="roles-label">${job.roles.length > 1 ? 'الوظائف المتاحة:' : 'الوظيفة المطلوبة:'}</span>
                <div class="roles-list">${rolesHtml}</div>
              </div>

              <div class="job-location">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span><strong>المكان:</strong> ${escapeHtml(job.location)}</span>
              </div>
            </div>

            <div class="job-card-footer">
              <button type="button" class="btn btn-primary btn-apply" data-apply-id="${escapeHtml(job.id)}">
                قدّم الآن
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* =========================================
     Modal Management
     ========================================= */
  function syncBodyScrollLock() {
    const applyOpen = Boolean(applyModal && !applyModal.hidden);
    const qrOpen = Boolean(qrModal && !qrModal.hidden);
    document.body.classList.toggle('modal-open', applyOpen || qrOpen);
  }

  function openApplyModal(jobId) {
    const job = JOB_LISTINGS.find((item) => item.id === jobId);
    if (!job) return;

    state.selectedJob = job;
    applicationForm.reset();
    clearAllFieldErrors();
    hideSubmitError();
    updateCvInputState();

    companyInput.value = job.company;

    if (job.roles.length > 1) {
      roleSelect.innerHTML =
        '<option value="">-- اختر الوظيفة المطلوبة --</option>' +
        job.roles
          .map((role) => `<option value="${escapeHtml(role)}">${escapeHtml(role)}</option>`)
          .join('');
      roleSelect.hidden = false;
      roleSelect.required = true;
      roleReadonlyInput.hidden = true;
      roleReadonlyInput.value = '';
    } else {
      roleSelect.hidden = true;
      roleSelect.required = false;
      roleSelect.innerHTML = '';
      roleReadonlyInput.hidden = false;
      roleReadonlyInput.value = job.roles[0];
    }

    applicationForm.hidden = false;
    applySuccessView.hidden = true;
    applyModal.hidden = false;
    syncBodyScrollLock();

    setTimeout(() => {
      if (!roleSelect.hidden) {
        roleSelect.focus();
      } else {
        fullNameAr.focus();
      }
    }, 60);
  }

  function closeApplyModal() {
    if (state.isSubmitting) return;
    applyModal.hidden = true;
    state.selectedJob = null;
    syncBodyScrollLock();
  }

  /* =========================================
     Validation Helpers
     ========================================= */
  function setFieldError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.classList.add('is-invalid');
  }

  function clearFieldError(inputEl, errorId) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = '';
    if (inputEl) inputEl.classList.remove('is-invalid');
  }

  function clearAllFieldErrors() {
    clearFieldError(fullNameAr, 'fullNameArError');
    clearFieldError(fullNameEn, 'fullNameEnError');
    clearFieldError(phoneInput, 'phoneError');
    clearFieldError(altPhoneInput, 'altPhoneError');
    clearFieldError(ageInput, 'ageError');
    clearFieldError(educationInput, 'educationError');
    clearFieldError(locationInput, 'locationError');
    clearFieldError(null, 'cvError');
    roleSelect.classList.remove('is-invalid');
  }

  function showSubmitError(msg) {
    formSubmitError.textContent = msg;
    formSubmitError.hidden = false;
  }

  function hideSubmitError() {
    formSubmitError.textContent = '';
    formSubmitError.hidden = true;
  }

  function updateCvInputState() {
    const noCv = noCvCheckbox.checked;
    cvFileInput.disabled = noCv;
    fileUploadBox.classList.toggle('is-disabled', noCv);
    cvRequiredStar.hidden = noCv;

    if (noCv) {
      cvFileInput.value = '';
      fileUploadBox.classList.remove('has-file');
      fileUploadTitle.textContent = 'تم اختيار: لا يوجد CV جاهز حاليًا';
      clearFieldError(null, 'cvError');
    } else if (cvFileInput.files && cvFileInput.files[0]) {
      fileUploadBox.classList.add('has-file');
      fileUploadTitle.textContent = `تم اختيار: ${cvFileInput.files[0].name}`;
    } else {
      fileUploadBox.classList.remove('has-file');
      fileUploadTitle.textContent = 'اضغط هنا لاختيار ملف السيرة الذاتية';
    }
  }

  function countWords(text) {
    return String(text || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function validateForm() {
    clearAllFieldErrors();
    hideSubmitError();
    let isValid = true;
    let firstInvalidEl = null;

    function markInvalid(el, errorId, msg) {
      setFieldError(el, errorId, msg);
      if (!firstInvalidEl && el) firstInvalidEl = el;
      isValid = false;
    }

    // Role
    if (!roleSelect.hidden && !roleSelect.value.trim()) {
      roleSelect.classList.add('is-invalid');
      if (!firstInvalidEl) firstInvalidEl = roleSelect;
      isValid = false;
    }

    // Arabic Full Name (>= 4 words, Arabic letters)
    const arVal = fullNameAr.value.trim();
    const arWords = countWords(arVal);
    const hasArabicOnly = /^[\u0600-\u06FF\s]+$/.test(arVal);
    if (!arVal) {
      markInvalid(fullNameAr, 'fullNameArError', 'الاسم رباعي باللغة العربية مطلوب.');
    } else if (!hasArabicOnly) {
      markInvalid(fullNameAr, 'fullNameArError', 'يرجى كتابة الاسم باللغة العربية فقط بدون أرقام أو حروف أجنبية.');
    } else if (arWords.length < 4) {
      markInvalid(fullNameAr, 'fullNameArError', 'يرجى كتابة الاسم رباعيًا كاملًا (4 أسماء على الأقل).');
    }

    // English Full Name (>= 4 words, English letters)
    const enVal = fullNameEn.value.trim();
    const enWords = countWords(enVal);
    const hasEnglishOnly = /^[A-Za-z\s'-]+$/.test(enVal);
    if (!enVal) {
      markInvalid(fullNameEn, 'fullNameEnError', 'الاسم رباعي باللغة الإنجليزية مطلوب.');
    } else if (!hasEnglishOnly) {
      markInvalid(fullNameEn, 'fullNameEnError', 'يرجى كتابة الاسم بالحروف الإنجليزية فقط.');
    } else if (enWords.length < 4) {
      markInvalid(fullNameEn, 'fullNameEnError', 'يرجى كتابة الاسم رباعيًا بالإنجليزية (4 أسماء على الأقل).');
    }

    // Phone (11 digits starting with 01)
    const cleanPhone = normalizeArabicDigits(phoneInput.value).replace(/\s+/g, '');
    phoneInput.value = cleanPhone;
    if (!/^01\d{9}$/.test(cleanPhone)) {
      markInvalid(phoneInput, 'phoneError', 'يرجى إدخال رقم موبايل صحيح مكون من 11 رقم ويبدأ بـ 01.');
    }

    // Alt Phone (optional, if provided must be 11 digits starting with 01)
    const cleanAltPhone = normalizeArabicDigits(altPhoneInput.value).replace(/\s+/g, '');
    altPhoneInput.value = cleanAltPhone;
    if (cleanAltPhone && !/^01\d{9}$/.test(cleanAltPhone)) {
      markInvalid(altPhoneInput, 'altPhoneError', 'الرقم البديل يجب أن يكون 11 رقم ويبدأ بـ 01.');
    }

    // Age
    const ageVal = Number(normalizeArabicDigits(ageInput.value));
    if (!ageInput.value.trim() || Number.isNaN(ageVal) || ageVal < 16 || ageVal > 65) {
      markInvalid(ageInput, 'ageError', 'يرجى إدخال عمر صحيح (من 16 إلى 65 سنة).');
    }

    // Education
    if (educationInput.value.trim().length < 2) {
      markInvalid(educationInput, 'educationError', 'يرجى إدخال المؤهل الدراسي والتخصص.');
    }

    // Location
    if (locationInput.value.trim().length < 2) {
      markInvalid(locationInput, 'locationError', 'يرجى إدخال محل الإقامة.');
    }

    // CV File
    if (!noCvCheckbox.checked) {
      const file = cvFileInput.files && cvFileInput.files[0];
      if (!file) {
        setFieldError(null, 'cvError', 'يرجى رفع ملف السيرة الذاتية أو تحديد خيار «لا يوجد لدي CV جاهز حاليًا».');
        if (!firstInvalidEl) firstInvalidEl = cvFileInput;
        isValid = false;
      } else {
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        if (!ALLOWED_CV_EXTENSIONS.includes(ext)) {
          setFieldError(null, 'cvError', 'صيغة الملف غير مدعومة. الصيغ المتاحة: PDF, DOC, DOCX, JPG, PNG.');
          if (!firstInvalidEl) firstInvalidEl = cvFileInput;
          isValid = false;
        } else if (file.size > MAX_CV_SIZE_BYTES) {
          setFieldError(null, 'cvError', 'حجم الملف يتجاوز 5 ميجابايت. يرجى اختيار ملف أصغر.');
          if (!firstInvalidEl) firstInvalidEl = cvFileInput;
          isValid = false;
        }
      }
    }

    if (firstInvalidEl) {
      firstInvalidEl.focus();
    }

    return isValid;
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIndex = result.indexOf(',');
        const base64 = commaIndex !== -1 ? result.slice(commaIndex + 1) : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('تعذر قراءة ملف السيرة الذاتية.'));
      reader.readAsDataURL(file);
    });
  }

  function setSubmitting(loading) {
    state.isSubmitting = loading;
    submitApplyBtn.disabled = loading;
    cancelApplyBtn.disabled = loading;
    closeApplyModalBtn.disabled = loading;
    submitSpinner.hidden = !loading;
    submitBtnText.textContent = loading ? 'جارٍ إرسال طلبك...' : 'إرسال طلب التقديم';
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (state.isSubmitting) return;
    if (!validateForm()) return;

    if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL') {
      showSubmitError(
        'تنبيه للمنظمين: لم يتم ربط رابط Google Apps Script بعد. يرجى وضع رابط النشر في المتغير GOOGLE_SCRIPT_URL بأعلى ملف app.js.'
      );
      return;
    }

    setSubmitting(true);
    hideSubmitError();

    try {
      const selectedRole = roleSelect.hidden ? roleReadonlyInput.value.trim() : roleSelect.value.trim();
      const hasCv = !noCvCheckbox.checked && cvFileInput.files && cvFileInput.files.length > 0;
      let cvFileName = '';
      let cvMimeType = '';
      let cvBase64 = '';

      if (hasCv) {
        const file = cvFileInput.files[0];
        cvFileName = file.name;
        cvMimeType = file.type || 'application/octet-stream';
        cvBase64 = await readFileAsBase64(file);
      }

      const payload = {
        timestamp: new Date().toISOString(),
        company: companyInput.value.trim(),
        role: selectedRole,
        fullNameAr: fullNameAr.value.trim(),
        fullNameEn: fullNameEn.value.trim(),
        phone: phoneInput.value.trim(),
        altPhone: altPhoneInput.value.trim(),
        age: ageInput.value.trim(),
        education: educationInput.value.trim(),
        location: locationInput.value.trim(),
        experience: experienceInput.value.trim(),
        hasCv: hasCv,
        cvFileName: cvFileName,
        cvMimeType: cvMimeType,
        cvBase64: cvBase64
      };

      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      let resultData = null;
      const textBody = await response.text();
      try {
        resultData = JSON.parse(textBody);
      } catch (_) {
        resultData = { status: 'success' };
      }

      if (resultData && resultData.status === 'error') {
        throw new Error(resultData.message || 'تعذر حفظ الطلب.');
      }

      // Show confirmation view
      successSummaryText.textContent = `تم تسجيل طلبك للالتحاق بوظيفة «${selectedRole}» لدى «${payload.company}» بنجاح. سيتولى فريق تراك التمكين الاقتصادي بـ YLY التقديم لك مباشرة ومتابعة الطلب.`;
      applicationForm.hidden = true;
      applySuccessView.hidden = false;
    } catch (err) {
      showSubmitError(
        'حدث خطأ أثناء إرسال الطلب. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى، أو التواصل مع فريق YLY في الفعالية.'
      );
      console.error('Submission error:', err);
    } finally {
      setSubmitting(false);
    }
  }

  /* =========================================
     QR Code Modal & Generator
     ========================================= */
  function getDefaultPortalUrl() {
    return window.location.href.split('#')[0];
  }

  function renderQrPreview() {
    if (!qrCanvas || !window.QRCodeGenerator) return;
    const url = (qrUrlInput && qrUrlInput.value.trim()) || getDefaultPortalUrl();
    if (qrUrlInput) qrUrlInput.value = url;
    try {
      window.QRCodeGenerator.drawToCanvas(qrCanvas, url, { poster: true });
    } catch (err) {
      alert(err.message || 'تعذر توليد رمز QR.');
    }
  }

  function openQrModal() {
    if (!qrModal) return;
    if (qrUrlInput && !qrUrlInput.value.trim()) {
      qrUrlInput.value = getDefaultPortalUrl();
    }
    qrModal.hidden = false;
    syncBodyScrollLock();
    renderQrPreview();
  }

  function closeQrModal() {
    if (!qrModal) return;
    qrModal.hidden = true;
    if (window.location.hash === '#qr') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    syncBodyScrollLock();
  }

  function downloadCanvasPng(posterMode, filename) {
    if (!window.QRCodeGenerator) return;
    const url = (qrUrlInput && qrUrlInput.value.trim()) || getDefaultPortalUrl();
    const exportCanvas = document.createElement('canvas');
    window.QRCodeGenerator.drawToCanvas(exportCanvas, url, { poster: posterMode });
    const link = document.createElement('a');
    link.download = filename;
    link.href = exportCanvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function checkHashRoute() {
    if (qrModal && window.location.hash === '#qr') {
      openQrModal();
    }
  }

  /* =========================================
     Event Listeners
     ========================================= */
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    clearSearchBtn.hidden = state.searchQuery.length === 0;
    renderJobs();
  });

  clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.hidden = true;
    renderJobs();
    searchInput.focus();
  });

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.activeCategory = pill.dataset.category || 'الكل';
      filterPills.forEach((btn) => {
        const active = btn === pill;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      renderJobs();
    });
  });

  resetFiltersBtn.addEventListener('click', () => {
    state.searchQuery = '';
    state.activeCategory = 'الكل';
    searchInput.value = '';
    clearSearchBtn.hidden = true;
    filterPills.forEach((btn) => {
      const active = btn.dataset.category === 'الكل';
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    renderJobs();
  });

  jobsGrid.addEventListener('click', (e) => {
    const applyBtn = e.target.closest('[data-apply-id]');
    if (applyBtn) {
      openApplyModal(applyBtn.dataset.applyId);
    }
  });

  // Modal Close & Form Events
  closeApplyModalBtn.addEventListener('click', closeApplyModal);
  cancelApplyBtn.addEventListener('click', closeApplyModal);
  successDoneBtn.addEventListener('click', closeApplyModal);

  applyModal.addEventListener('click', (e) => {
    if (e.target === applyModal) closeApplyModal();
  });

  noCvCheckbox.addEventListener('change', updateCvInputState);
  cvFileInput.addEventListener('change', () => {
    clearFieldError(null, 'cvError');
    updateCvInputState();
  });

  phoneInput.addEventListener('input', () => {
    phoneInput.value = normalizeArabicDigits(phoneInput.value).replace(/[^\d]/g, '');
  });

  altPhoneInput.addEventListener('input', () => {
    altPhoneInput.value = normalizeArabicDigits(altPhoneInput.value).replace(/[^\d]/g, '');
  });

  applicationForm.addEventListener('submit', handleFormSubmit);

  // QR Modal Events (optional if QR modal is present)
  if (openQrModalLink && qrModal) {
    openQrModalLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = 'qr';
      openQrModal();
    });
  }

  if (closeQrModalBtn) {
    closeQrModalBtn.addEventListener('click', closeQrModal);
  }
  if (qrModal) {
    qrModal.addEventListener('click', (e) => {
      if (e.target === qrModal) closeQrModal();
    });
  }

  if (regenerateQrBtn) {
    regenerateQrBtn.addEventListener('click', renderQrPreview);
  }
  if (qrUrlInput) {
    qrUrlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        renderQrPreview();
      }
    });
  }

  if (downloadQrBtn) {
    downloadQrBtn.addEventListener('click', () => {
      downloadCanvasPng(true, 'menna-lahlna-jobs-qr-poster.png');
    });
  }

  if (downloadPureQrBtn) {
    downloadPureQrBtn.addEventListener('click', () => {
      downloadCanvasPng(false, 'menna-lahlna-jobs-qr.png');
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (applyModal && !applyModal.hidden) closeApplyModal();
      if (qrModal && !qrModal.hidden) closeQrModal();
    }
  });

  window.addEventListener('hashchange', checkHashRoute);

  // Initialize App
  updateCategoryCounts();
  renderJobs();
  checkHashRoute();
})();
