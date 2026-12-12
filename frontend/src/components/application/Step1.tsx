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
    <div className="mx-auto w-full max-w-xl space-y-5">
      <div className="space-y-4 rounded-2xl bg-white p-5 shadow-float sm:p-6">
        {/* Nama */}
        <div>
          <label className="field-label" htmlFor="name">Nama lengkap</label>
          <div className={`field ${errors.name ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">person</span>
            <input type="text" id="name" name="name" value={formData.name || ''} onChange={handleChange}
              placeholder="Sesuai KTP, mis. Siti Rahmawati" className="field-input" autoComplete="name" autoCapitalize="words" required />
          </div>
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>

        {/* Jenis Kelamin — segmented */}
        <div>
          <span className="field-label">Jenis kelamin</span>
          <div id="group_gender" role="radiogroup" aria-label="Jenis kelamin" className={`grid grid-cols-2 gap-3 ${errors.gender ? 'rounded-xl ring-2 ring-error/40 ring-offset-2' : ''}`}>
            {[{ v: 'male', icon: 'male', label: 'Laki-laki' }, { v: 'female', icon: 'female', label: 'Perempuan' }].map((opt) => (
              <label
                key={opt.v}
                className={`flex min-h-12 items-center justify-center gap-2 px-4 cursor-pointer rounded-xl type-body font-semibold transition-all duration-200 active:scale-[0.97] ${
                  formData.gender === opt.v
                    ? 'bg-primary text-on-primary shadow-md shadow-primary/25'
                    : 'bg-white ring-1 ring-inset ring-outline-variant/60 text-on-surface hover:ring-primary/50'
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
            Email <span className="font-normal text-outline">(opsional)</span>
          </label>
          <div className={`field ${errors.email ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">mail</span>
            <input type="email" id="email" name="email" value={formData.email || ''} onChange={handleChange}
              placeholder="nama@email.com" className="field-input" autoComplete="email" inputMode="email" autoCapitalize="none" />
          </div>
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        {/* Telepon */}
        <div>
          <label className="field-label" htmlFor="phone">Nomor WhatsApp</label>
          <div className={`field ${errors.phone ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">call</span>
            <input type="tel" id="phone" name="phone" value={formData.phone || ''} onChange={handleChange}
              placeholder="mis. 0812 3456 7890" className="field-input" autoComplete="tel" inputMode="tel" required />
          </div>
          {errors.phone && <p className="field-error">{errors.phone}</p>}
        </div>

        {/* Alamat */}
        <div>
          <label className="field-label" htmlFor="address">Alamat domisili</label>
          <div className={`field field--textarea ${errors.address ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">home</span>
            <textarea id="address" name="address" value={formData.address || ''}
              onChange={(e) => updateFormData({ address: e.target.value })}
              placeholder="Jalan, RT/RW, kelurahan, kota" className="field-input" autoComplete="street-address" required />
          </div>
          {errors.address && <p className="field-error">{errors.address}</p>}
        </div>

        {/* Tempat & Tanggal Lahir */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="birth_place">Tempat lahir</label>
            <div className={`field ${errors.birth_place ? 'field--error' : ''}`}>
              <span className="field-icon material-symbols-outlined">location_on</span>
              <input type="text" id="birth_place" name="birth_place" value={formData.birth_place || ''} onChange={handleChange}
                placeholder="mis. Purwokerto" className="field-input" autoCapitalize="words" required />
            </div>
            {errors.birth_place && <p className="field-error">{errors.birth_place}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="birth_date">Tanggal lahir</label>
            <div className={`field ${errors.birth_date ? 'field--error' : ''}`}>
              <span className="field-icon material-symbols-outlined">calendar_month</span>
              <input type="date" id="birth_date" name="birth_date" value={formData.birth_date || ''} onChange={handleChange}
                className="field-input" autoComplete="bday" max={new Date(new Date().getFullYear() - 15, 0, 1).toISOString().slice(0, 10)} required />
            </div>
            {errors.birth_date && <p className="field-error">{errors.birth_date}</p>}
          </div>
        </div>

        {/* Portfolio */}
        <div>
          <label className="field-label" htmlFor="portfolio_url">
            Tautan portofolio <span className="font-normal text-outline">(opsional)</span>
          </label>
          <div className={`field ${errors.portfolio_url ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">link</span>
            <input type="url" id="portfolio_url" name="portfolio_url" value={formData.portfolio_url || ''} onChange={handleChange}
              placeholder="https://…" className="field-input" inputMode="url" autoCapitalize="none" />
          </div>
          {errors.portfolio_url && <p className="field-error">{errors.portfolio_url}</p>}
        </div>

        {/* GitHub */}
        <div>
          <label className="field-label" htmlFor="github_url">
            GitHub <span className="font-normal text-outline">(opsional)</span>
          </label>
          <div className={`field ${errors.github_url ? 'field--error' : ''}`}>
            <span className="field-icon material-symbols-outlined">code</span>
            <input type="url" id="github_url" name="github_url" value={formData.github_url || ''} onChange={handleChange}
              placeholder="https://github.com/…" className="field-input" inputMode="url" autoCapitalize="none" />
          </div>
          {errors.github_url && <p className="field-error">{errors.github_url}</p>}
        </div>
      </div>

      {/* Quick Tip */}
      <div className="flex gap-3 items-start px-1">
        <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">lock</span>
        <div>
          <h4 className="type-body font-bold text-on-surface">Data Anda aman</h4>
          <p className="type-meta text-on-surface-variant mt-0.5">
            Informasi pribadi Anda hanya diakses tim HRD HBM Corporation dan tidak dibagikan ke pihak ketiga.
          </p>
        </div>
      </div>
    </div>
  );
}
