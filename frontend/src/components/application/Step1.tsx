'use client';

interface Step1Props {
  formData: any;
  updateFormData: (data: any) => void;
  campaign?: any;
  errors?: Record<string, string>;
}

export default function Step1({ formData, updateFormData, campaign, errors = {} }: Step1Props) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFormData({ [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">Informasi Dasar</h2>
        <p className="text-on-surface-variant text-sm">Mari mulai dengan melengkapi informasi pribadi Anda untuk membangun profil.</p>
      </div>

      <div className="space-y-8">
        <div className="space-y-6">
          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="name">Nama Lengkap</label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.name ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_name">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                <span className="material-symbols-outlined">person</span>
              </div>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name || ''}
                onChange={handleChange}
                placeholder="Contoh: Alexander Sterling"
                className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
                required
              />
            </div>
            {errors.name && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.name}</p>}
          </div>

          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1">Jenis Kelamin</label>
            <div className={`grid grid-cols-2 gap-4 ${errors.gender ? 'p-2 border border-error ring-1 ring-error/20 rounded-2xl' : ''}`}>
              <label className={`relative flex items-center justify-center p-4 cursor-pointer rounded-2xl border transition-all duration-300 ${formData.gender === 'male' ? 'bg-primary/5 border-primary shadow-sm shadow-primary/10' : 'bg-surface-container-low border-transparent hover:bg-surface-container'}`}>
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  checked={formData.gender === 'male'}
                  onChange={handleChange}
                  className="sr-only"
                  required
                />
                <div className="flex flex-col items-center gap-2">
                  <span className={`material-symbols-outlined text-2xl ${formData.gender === 'male' ? 'text-primary' : 'text-on-surface-variant/50'}`}>male</span>
                  <span className={`text-sm font-semibold ${formData.gender === 'male' ? 'text-primary' : 'text-on-surface-variant'}`}>Laki-laki</span>
                </div>
              </label>
              <label className={`relative flex items-center justify-center p-4 cursor-pointer rounded-2xl border transition-all duration-300 ${formData.gender === 'female' ? 'bg-primary/5 border-primary shadow-sm shadow-primary/10' : 'bg-surface-container-low border-transparent hover:bg-surface-container'}`}>
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  checked={formData.gender === 'female'}
                  onChange={handleChange}
                  className="sr-only"
                  required
                />
                <div className="flex flex-col items-center gap-2">
                  <span className={`material-symbols-outlined text-2xl ${formData.gender === 'female' ? 'text-primary' : 'text-on-surface-variant/50'}`}>female</span>
                  <span className={`text-sm font-semibold ${formData.gender === 'female' ? 'text-primary' : 'text-on-surface-variant'}`}>Perempuan</span>
                </div>
              </label>
            </div>
            {errors.gender && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.gender}</p>}
          </div>

          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="email">
              Alamat Email <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span>
            </label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.email ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_email">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                <span className="material-symbols-outlined">mail</span>
              </div>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email || ''}
                onChange={handleChange}
                placeholder="alexander@prestige.com"
                className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
              />
            </div>
            {errors.email && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.email}</p>}
          </div>

          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="phone">Nomor Telepon</label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.phone ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_phone">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                <span className="material-symbols-outlined">call</span>
              </div>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
                placeholder="0812-XXXX-XXXX"
                className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
                required
              />
            </div>
            {errors.phone && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.phone}</p>}
          </div>
          
          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="address">Alamat Lengkap</label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.address ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_address">
              <div className="absolute top-5 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                <span className="material-symbols-outlined">home</span>
              </div>
              <textarea
                id="address"
                name="address"
                value={formData.address || ''}
                onChange={(e) => updateFormData({ address: e.target.value })}
                placeholder="Tuliskan alamat domisili lengkap Anda"
                className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg resize-none min-h-[120px]"
                required
              />
            </div>
            {errors.address && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.address}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="group">
              <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="birth_place">Tempat Lahir</label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.birth_place ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_birth_place">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                  <span className="material-symbols-outlined">location_on</span>
                </div>
                <input
                  type="text"
                  id="birth_place"
                  name="birth_place"
                  value={formData.birth_place || ''}
                  onChange={handleChange}
                  placeholder="Contoh: Purwokerto"
                  className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
                  required
                />
              </div>
              {errors.birth_place && <p className="text-error text-[10px] mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.birth_place}</p>}
            </div>

            <div className="group">
              <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="birth_date">Tanggal Lahir</label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.birth_date ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_birth_date">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                  <span className="material-symbols-outlined">calendar_month</span>
                </div>
                <input
                  type="date"
                  id="birth_date"
                  name="birth_date"
                  value={formData.birth_date || ''}
                  onChange={handleChange}
                  className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
                  required
                />
              </div>
              {errors.birth_date && <p className="text-error text-[10px] mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.birth_date}</p>}
            </div>
          </div>

          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="portfolio_url">
              URL Portfolio / Website Pribadi <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span>
            </label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.portfolio_url ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_portfolio_url">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                <span className="material-symbols-outlined">link</span>
              </div>
              <input
                type="url"
                id="portfolio_url"
                name="portfolio_url"
                value={formData.portfolio_url || ''}
                onChange={handleChange}
                placeholder="https://dribbble.com/alexander"
                className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
              />
            </div>
            {errors.portfolio_url && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.portfolio_url}</p>}
          </div>

          <div className="group">
            <label className="block text-sm font-semibold text-on-surface-variant mb-2 ml-1" htmlFor="github_url">
              URL GitHub <span className="text-[10px] font-medium opacity-50 ml-1">(Opsional)</span>
            </label>
            <div className={`relative bg-surface-container-low rounded-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/40 focus-within:bg-surface-container-lowest overflow-hidden border ${errors.github_url ? 'border-error ring-1 ring-error/20' : 'border-transparent'}`} id="group_github_url">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-on-surface-variant/50">
                <span className="material-symbols-outlined">code</span>
              </div>
              <input
                type="url"
                id="github_url"
                name="github_url"
                value={formData.github_url || ''}
                onChange={handleChange}
                placeholder="https://github.com/alexander"
                className="w-full bg-transparent border-none py-5 pl-12 pr-6 text-on-surface font-medium placeholder:text-on-surface-variant/30 focus:ring-0 text-lg"
              />
            </div>
            {errors.github_url && <p className="text-error text-xs mt-2 ml-1 font-bold animate-in fade-in slide-in-from-top-1">{errors.github_url}</p>}
          </div>
        </div>

        {/* Quick Tip Card */}
        <div className="flex gap-3.5 items-start p-5 rounded-2xl bg-primary/[0.03] border border-primary/8">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-primary text-lg">lock</span>
          </div>
          <div>
            <h4 className="text-on-surface font-bold text-sm">Data Anda Aman</h4>
            <p className="text-on-surface-variant text-xs mt-1 leading-relaxed">
              Informasi pribadi Anda hanya diakses oleh tim HRD HBM Corporation dan tidak akan dibagikan kepada pihak ketiga.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
