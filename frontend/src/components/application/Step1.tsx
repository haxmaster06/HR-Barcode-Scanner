'use client';

interface Step1Props {
  formData: any;
  updateFormData: (data: any) => void;
  campaign?: any;
  errors?: Record<string, string>;
}

export default function Step1({ formData, updateFormData, errors = {} }: Step1Props) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFormData({ [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-8 hbm-reveal w-full max-w-xl mx-auto">
      <div className="text-center">
        <h2 className="text-xl font-headline font-bold text-on-surface mb-1.5">Informasi Dasar</h2>
        <p className="text-on-surface-variant text-sm">Mari mulai dengan melengkapi informasi pribadi Anda.</p>
      </div>

      <div className="space-y-4">
        {/* Nama */}
        <div>
          <label className="field-label" htmlFor="name">Nama Lengkap</label>
          <div className={`field ${errors.name ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">person</span>
            <input type="text" id="name" name="name" value={formData.name || ''} onChange={handleChange}
              placeholder="Contoh: Alexander Sterling" className="field-input" required />
          </div>
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>

        {/* Jenis Kelamin — segmented */}
        <div>
          <label className="field-label">Jenis Kelamin</label>
          <div className="grid grid-cols-2 gap-3">
            {[{ v: 'male', icon: 'male', label: 'Laki-laki' }, { v: 'female', icon: 'female', label: 'Perempuan' }].map((opt) => (
              <label
                key={opt.v}
                className={`flex items-center justify-center gap-2 py-3 px-4 cursor-pointer rounded-xl border text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
                  formData.gender === opt.v
                    ? 'bg-primary/8 border-primary text-primary shadow-sm shadow-primary/10'
                    : 'bg-surface-container-lowest border-outline-variant/55 text-on-surface-variant hover:border-outline-variant'
                }`}
              >
                <input type="radio" name="gender" value={opt.v} checked={formData.gender === opt.v} onChange={handleChange} className="sr-only" required />
                <span className="material-symbols-outlined text-[20px]">{opt.icon}</span>
                {opt.label}
              </label>
            ))}
          </div>
          {errors.gender && <p className="field-error">{errors.gender}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="field-label" htmlFor="email">
            Alamat Email <span className="text-[11px] font-normal text-on-surface-variant/60 ml-0.5">(Opsional)</span>
          </label>
          <div className={`field ${errors.email ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">mail</span>
            <input type="email" id="email" name="email" value={formData.email || ''} onChange={handleChange}
              placeholder="alexander@prestige.com" className="field-input" />
          </div>
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        {/* Telepon */}
        <div>
          <label className="field-label" htmlFor="phone">Nomor Telepon</label>
          <div className={`field ${errors.phone ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">call</span>
            <input type="tel" id="phone" name="phone" value={formData.phone || ''} onChange={handleChange}
              placeholder="0812-XXXX-XXXX" className="field-input" required />
          </div>
          {errors.phone && <p className="field-error">{errors.phone}</p>}
        </div>

        {/* Alamat */}
        <div>
          <label className="field-label" htmlFor="address">Alamat Lengkap</label>
          <div className={`field field--textarea ${errors.address ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">home</span>
            <textarea id="address" name="address" value={formData.address || ''}
              onChange={(e) => updateFormData({ address: e.target.value })}
              placeholder="Tuliskan alamat domisili lengkap Anda" className="field-input" required />
          </div>
          {errors.address && <p className="field-error">{errors.address}</p>}
        </div>

        {/* Tempat & Tanggal Lahir */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="birth_place">Tempat Lahir</label>
            <div className={`field ${errors.birth_place ? 'field--error' : ''}`}>
              <span className="field-icon material-symbols-outlined">location_on</span>
              <input type="text" id="birth_place" name="birth_place" value={formData.birth_place || ''} onChange={handleChange}
                placeholder="Contoh: Purwokerto" className="field-input" required />
            </div>
            {errors.birth_place && <p className="field-error">{errors.birth_place}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="birth_date">Tanggal Lahir</label>
            <div className={`field ${errors.birth_date ? 'field--error' : ''}`}>
              <span className="field-icon material-symbols-outlined">calendar_month</span>
              <input type="date" id="birth_date" name="birth_date" value={formData.birth_date || ''} onChange={handleChange}
                className="field-input" required />
            </div>
            {errors.birth_date && <p className="field-error">{errors.birth_date}</p>}
          </div>
        </div>

        {/* Portfolio */}
        <div>
          <label className="field-label" htmlFor="portfolio_url">
            URL Portfolio / Website <span className="text-[11px] font-normal text-on-surface-variant/60 ml-0.5">(Opsional)</span>
          </label>
          <div className={`field ${errors.portfolio_url ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">link</span>
            <input type="url" id="portfolio_url" name="portfolio_url" value={formData.portfolio_url || ''} onChange={handleChange}
              placeholder="https://dribbble.com/alexander" className="field-input" />
          </div>
          {errors.portfolio_url && <p className="field-error">{errors.portfolio_url}</p>}
        </div>

        {/* GitHub */}
        <div>
          <label className="field-label" htmlFor="github_url">
            URL GitHub <span className="text-[11px] font-normal text-on-surface-variant/60 ml-0.5">(Opsional)</span>
          </label>
          <div className={`field ${errors.github_url ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">code</span>
            <input type="url" id="github_url" name="github_url" value={formData.github_url || ''} onChange={handleChange}
              placeholder="https://github.com/alexander" className="field-input" />
          </div>
          {errors.github_url && <p className="field-error">{errors.github_url}</p>}
        </div>
      </div>

      {/* Quick Tip */}
      <div className="flex gap-3 items-start p-4 rounded-xl bg-primary/[0.04] border border-primary/10">
        <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">lock</span>
        <div>
          <h4 className="text-on-surface font-bold text-[13px]">Data Anda Aman</h4>
          <p className="text-on-surface-variant text-xs mt-0.5 leading-relaxed">
            Informasi pribadi Anda hanya diakses tim HRD HBM Corporation dan tidak dibagikan ke pihak ketiga.
          </p>
        </div>
      </div>
    </div>
  );
}
