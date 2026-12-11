<div align="center">

# BudgetFlow

**Kişisel Finans ve Bütçe Yönetim Sistemi**

Angular ile geliştirilmiş, gelir ve gider takibi, aylık bütçe yönetimi ve finansal hedef planlamasını bir araya getiren reaktif web uygulaması.

![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![RxJS](https://img.shields.io/badge/RxJS-B7178C?style=flat-square&logo=reactivex&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=flat-square&logo=css&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Tests](https://img.shields.io/badge/tests-1296%20passed-brightgreen?style=flat-square)

</div>

## İçindekiler

- [Proje hakkında](#proje-hakkında)
- [Özellikler](#özellikler)
- [Kullanılan teknolojiler](#kullanılan-teknolojiler)
- [Kurulum ve çalıştırma](#kurulum-ve-çalıştırma)
- [Uygulama mimarisi](#uygulama-mimarisi)
- [Proje dizin yapısı](#proje-dizin-yapısı)
- [Sayfalar ve yönlendirme](#sayfalar-ve-yönlendirme)
- [Veri modelleri](#veri-modelleri)
- [State yönetimi](#state-yönetimi)
- [İş kuralları ve finansal hesaplamalar](#iş-kuralları-ve-finansal-hesaplamalar)
- [Formlar ve doğrulama](#formlar-ve-doğrulama)
- [Kalıcı veri yönetimi](#kalıcı-veri-yönetimi)
- [API entegrasyonu](#api-entegrasyonu)
- [Oturum yönetimi](#oturum-yönetimi)
- [Tema ve kullanıcı deneyimi](#tema-ve-kullanıcı-deneyimi)
- [Testler](#testler)
- [Teknik kazanımlar](#teknik-kazanımlar)
- [Kapsam ve sınırlamalar](#kapsam-ve-sınırlamalar)
- [Geliştirici](#geliştirici)

## Proje hakkında

BudgetFlow, kişisel finans verilerinin tek bir arayüz üzerinden yönetilmesini sağlayan, Angular odaklı bir full frontend projesidir. Kullanıcı gelir ve giderlerini kaydedebilir, harcamalarını kategorilere göre filtreleyebilir, aylık harcama limitleri belirleyebilir ve birikim hedeflerini takip edebilir.

Proje, Angular mentörlük sürecinde orta seviye uygulama geliştirme çalışması olarak hazırlanmıştır. Temel amaç; standalone component mimarisi, reaktif state yönetimi, servis tabanlı iş kuralları, routing, form doğrulama, HTTP iletişimi ve test süreçlerini bütünleşik bir uygulamada kullanmaktır.

Finansal işlemler için ayrı bir backend veya veritabanı gerekmez. Veriler tarayıcıda saklanır; harici HTTP entegrasyonu örnek kullanıcı verilerini görüntülemek için kullanılır.

## Özellikler

| Modül             | İşlevler                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------- |
| Dashboard         | Aylık gelir, gider, bakiye, harcama oranı ve son üç aylık karşılaştırma                   |
| İşlemlerim        | Gelir/gider listeleme, tür ve kategori filtreleme, ekleme, düzenleme, silme               |
| Bütçelerim        | Kategori ve ay bazlı limit oluşturma, düzenleme, silme, kullanım oranı ve limit uyarıları |
| Finansal Hedefler | Hedef oluşturma, düzenleme, silme, birikim ekleme ve tamamlanma takibi                    |
| API Kullanıcıları | JSONPlaceholder üzerinden kullanıcı listeleme, yüklenme ve hata durumları                 |
| Giriş             | Kullanıcı adıyla demo oturumu, oturum koruması ve çıkış                                   |
| Ayarlar           | Açık/koyu tema tercihi ve kalıcı tema yönetimi                                            |

### Dashboard

- Seçilen aya ait toplam gelir ve giderleri hesaplar.
- Kalan bakiyeyi ve gelir içindeki harcama oranını gösterir.
- Gelirin bulunmadığı durumlarda harcama oranının yanıltıcı gösterilmesini önler.
- Seçili ay ve önceki iki ayın finansal verilerini CSS tabanlı yatay çubuklarla karşılaştırır.
- İşlem kayıtları değiştiğinde özetleri Signals üzerinden yeniden hesaplar.

### Gelir ve gider yönetimi

- Açıklama, tutar, işlem türü, kategori ve tarih içeren kayıtlar oluşturur.
- Gelir ve gider kategorilerini ayrı veri tipleriyle yönetir.
- Tür ve kategori filtrelerini birlikte uygular; uyumsuz kategori seçimlerini temizler.
- Düzenleme ve silme işlemlerinde kayıt kimliğini kullanır.
- Silme öncesinde onay penceresi, işlem sonucunda bildirim ve boş liste durumunda açıklayıcı mesaj sunar.

### Bütçe yönetimi

- Her gider kategorisi için aylık harcama limiti oluşturur.
- İlgili ay ve kategorideki giderleri otomatik toplar.
- Harcanan tutarı, kalan limiti ve kullanım yüzdesini gösterir.
- %80 üzerindeki kullanımda uyarı, %100 üzerindeki kullanımda limit aşımı durumu gösterir.
- Aynı kategori ve ay için mükerrer bütçe oluşturulmasını engeller.

### Finansal hedefler

- Hedef adı ve hedef tutarı üzerinden birikim planı oluşturur.
- Mevcut birikim, kalan tutar ve ilerleme yüzdesini hesaplar.
- Hedefe birikim eklemeyi ve hedef bilgilerini düzenlemeyi destekler.
- Tamamlanan hedefleri ayrı durumla gösterir.
- Hedef tutarını aşan birikimleri ve mevcut birikimin altına düşen hedef tutarlarını engeller.
- Toplam hedef, toplam birikim ve tamamlanan hedef sayılarını özet kartlarında gösterir.

## Kullanılan teknolojiler

| Teknoloji                  | Kullanım amacı                                                            |
| -------------------------- | ------------------------------------------------------------------------- |
| Angular                    | Standalone component, routing, dependency injection ve uygulama altyapısı |
| TypeScript                 | Tip güvenli veri modelleri ve iş kuralları                                |
| Angular Signals            | Reaktif state ve türetilmiş finansal hesaplamalar                         |
| Reactive Forms             | Form state, kullanıcı girdileri ve validasyon                             |
| Angular Router             | Sayfa geçişleri, route parametreleri, guard ve lazy loading               |
| HttpClient / RxJS          | HTTP GET isteği, observable akışı ve abonelik yaşam döngüsü               |
| localStorage               | Finansal kayıtlar, demo oturumu ve tema tercihi                           |
| HTML / CSS                 | Responsive arayüz, tema değişkenleri ve grafik çubukları                  |
| Lucide (`@lucide/angular`) | Arayüz ikonları                                                           |
| Vitest / Angular TestBed   | Unit, component ve entegrasyon testleri                                   |
| JSONPlaceholder            | Örnek REST API                                                            |

## Kurulum ve çalıştırma

Gereksinimler: Projenin `package.json` dosyasındaki Angular sürümüyle uyumlu Node.js, npm ve Git. Angular CLI komutları proje bağımlılıkları üzerinden çalıştırılabilir.

GitHub üzerindeki **Code → HTTPS** bölümünden repository adresini kopyalayarak projeyi klonlayın:

```bash
git clone <repository-url>
cd budget-flow
npm install
npx ng serve
```

Tarayıcıda `http://localhost:4200` adresini açın. Giriş ekranında bir kullanıcı adı girerek uygulamayı kullanmaya başlayabilirsiniz. İlk kullanımda örnek finansal veriler yüklenir. Dashboard üzerinde örnek kayıtların bulunduğu ayı seçerek verileri inceleyebilirsiniz.

### Production build

```bash
npx ng build
```

Derleme çıktısı `dist/budget-flow` altında oluşturulur.

### Testleri çalıştırma

```bash
npx ng test --watch=false
```

Geliştirme sırasında izleme modu için:

```bash
npx ng test
```

## Uygulama mimarisi

BudgetFlow, sayfa bileşenleri ile veri yönetimi ve iş kurallarını birbirinden ayıran servis tabanlı bir yapıya sahiptir. Standalone component'ler gerekli bağımlılıklarını kendi `imports` alanlarında tanımlar. Servisler dependency injection ile kullanılır.

```mermaid
flowchart TD
    UI[Sayfa componentleri ve formlar] --> S[Finansal servisler]
    S --> V[İş kuralları ve doğrulama]
    V --> ST[Signals state]
    ST --> C[Computed hesaplamalar]
    C --> UI
    ST --> E[Effect]
    E --> SS[StorageService]
    SS --> LS[(localStorage)]
    U[API Kullanıcıları] --> US[UserService]
    US --> API[JSONPlaceholder API]
```

### Servisler

| Servis               | Sorumluluk                                                           |
| -------------------- | -------------------------------------------------------------------- |
| `TransactionService` | Gelir/gider CRUD işlemleri, validasyon ve işlem state'i              |
| `BudgetService`      | Bütçe CRUD işlemleri, kategori/ay benzersizliği ve limit doğrulaması |
| `GoalService`        | Hedef CRUD işlemleri, birikim ekleme ve hedef tutarı kuralları       |
| `StorageService`     | JSON serileştirme, okuma, yazma, silme ve anahtar kontrolü           |
| `AuthService`        | Demo kullanıcı oturumu ve giriş/çıkış durumu                         |
| `SettingsService`    | Tema state'i, DOM üzerinde tema uygulama ve kalıcı tercih            |
| `UserService`        | HttpClient üzerinden kullanıcı verilerinin alınması                  |
| `ToastService`       | Reaktif bildirim state'i ve zamanlayıcı yönetimi                     |

### Tekrar kullanılabilir component'ler

| Component         | Sorumluluk                                               |
| ----------------- | -------------------------------------------------------- |
| `Header`          | Kullanıcı adı, oturum ve üst navigasyon                  |
| `Sidebar`         | Sayfalar arası navigasyon                                |
| `TransactionCard` | İşlem bilgileri, düzenleme ve silme event'leri           |
| `SummaryCard`     | Dashboard ve hedef sayfasındaki parametrik özet kartları |
| `Modal`           | Ortak onay ve bilgilendirme penceresi                    |
| `Toast`           | Başarı, hata, uyarı ve bilgi mesajları                   |
| `MainLayout`      | Korumalı sayfaların ortak yerleşimi                      |

Component iletişiminde signal tabanlı `input()` ve `output()` yapıları kullanılır. Örneğin işlem kartı veriyi input üzerinden alır, düzenleme veya silme isteğini üst component'e output ile iletir. Veri değişikliği kartın kendisinde değil, ilgili sayfa ve servis üzerinden gerçekleştirilir.

## Proje dizin yapısı

```text
src/
├── app/
│   ├── components/       # Header, Sidebar, Modal, Toast, kartlar
│   ├── constants/        # Kategori etiketleri, storage anahtarları, regex
│   ├── data/             # Örnek işlem, bütçe ve hedef kayıtları
│   ├── guards/           # AuthGuard ve GuestGuard
│   ├── layouts/          # MainLayout
│   ├── models/           # Interface ve type tanımları
│   ├── pages/
│   │   ├── dashboard/
│   │   ├── transactions/
│   │   ├── transaction-form/
│   │   ├── budgets/
│   │   ├── budget-form/
│   │   ├── goals/
│   │   ├── goal-form/
│   │   ├── users/
│   │   ├── login/
│   │   └── settings/
│   ├── pipes/            # tryFormat ve category
│   ├── services/         # State, iş kuralları, storage ve HTTP
│   ├── utils/            # Tarih, ID, form, kategori ve storage yardımcıları
│   ├── validators/       # Ortak ve işlem odaklı validator fonksiyonları
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── app.ts
├── main.ts
├── index.html
└── styles.css
```

Test dosyaları (`*.spec.ts`) ilgili component, service, pipe, guard veya utility dosyalarıyla aynı dizinde tutulur.

## Sayfalar ve yönlendirme

| Route                    | Sayfa             | Yükleme |
| ------------------------ | ----------------- | ------- |
| `/login`                 | Demo giriş ekranı | Eager   |
| `/dashboard`             | Finansal özet     | Eager   |
| `/transactions`          | İşlem listesi     | Eager   |
| `/transactions/add`      | Yeni işlem        | Eager   |
| `/transactions/edit/:id` | İşlem düzenleme   | Eager   |
| `/budgets`               | Aylık bütçeler    | Lazy    |
| `/budgets/add`           | Bütçe oluşturma   | Lazy    |
| `/budgets/edit/:id`      | Bütçe düzenleme   | Lazy    |
| `/goals`                 | Finansal hedefler | Lazy    |
| `/goals/add`             | Hedef oluşturma   | Lazy    |
| `/goals/edit/:id`        | Hedef düzenleme   | Lazy    |
| `/users`                 | API kullanıcıları | Lazy    |
| `/settings`              | Tema tercihleri   | Lazy    |

- Ana route, Dashboard'a yönlendirilir.
- Tanımsız adresler wildcard route ile Dashboard'a yönlendirilir; oturum koruması geçerliliğini korur.
- Korumalı sayfalar `MainLayout` altında child route olarak tanımlanır.
- Bütçe, hedef, kullanıcı ve ayarlar ekranları `loadComponent()` ile ihtiyaç anında yüklenir.
- Ekleme ve düzenleme ekranlarında ortak form component'leri kullanılır.

## Veri modelleri

| Model                     | Alanlar                                                        |
| ------------------------- | -------------------------------------------------------------- |
| `Transaction`             | `id`, `description`, `amount`, `date`, `type`, `category`      |
| `Budget`                  | `id`, `category`, `month`, `limit`                             |
| `BudgetSummary`           | Budget alanları + `spent`, `remaining`, `percentage`, `status` |
| `Goal`                    | `id`, `name`, `targetAmount`, `savedAmount`                    |
| `GoalSummary`             | Goal alanları + `remaining`, `percentage`, `isCompleted`       |
| `MonthlyFinancialSummary` | `month`, `income`, `expense`, `balance`                        |
| `AuthUser`                | `name`                                                         |
| `Settings`                | `theme`                                                        |
| `User`                    | API kullanıcı kimliği, ad, iletişim, adres ve şirket bilgileri |

`Transaction` modeli discriminated union olarak tanımlanır: `income` türü yalnızca gelir kategorilerini, `expense` türü yalnızca gider kategorilerini kullanabilir. `Omit` ile oluşturulan input modelleri, yeni kayıtlarda servis tarafından üretilen ID gibi alanları form girdilerinden ayırır.

## State yönetimi

Uygulamada harici state management kütüphanesi yerine Angular Signals kullanılır.

- `signal()`: Değişebilir işlem, bütçe, hedef, oturum ve tema state'i.
- `computed()`: Filtrelenmiş işlemler, aylık toplamlar, bütçe kullanım yüzdeleri ve hedef özetleri.
- `effect()`: Finansal kayıtları localStorage'a yazma ve tema tercihlerini uygulama gibi yan etkiler.
- `asReadonly()`: Oturum ve tema gibi state'lerin dışarıya salt okunur biçimde sunulması.
- `structuredClone()`: Finansal servislerde döndürülen kayıtları iç state'ten ayırma.

CRUD işlemlerinde yeni dizi veya nesne referansları üretilir. Böylece state değişiklikleri Angular'ın reaktif mekanizmasıyla takip edilir. Dashboard veya bütçe ekranı, işlem değişikliklerini manuel olarak yeniden yüklemeye gerek kalmadan hesaplamalarına yansıtır.

## İş kuralları ve finansal hesaplamalar

| Hesaplama            | Formül                                              |
| -------------------- | --------------------------------------------------- |
| Bakiye               | Toplam gelir − toplam gider                         |
| Harcama oranı        | Toplam gider / toplam gelir × 100 (gelir pozitifse) |
| Kalan bütçe          | Limit − ilgili ay ve kategorideki giderler          |
| Bütçe kullanım oranı | Harcanan tutar / limit × 100                        |
| Kalan hedef tutarı   | Hedef tutarı − mevcut birikim                       |
| Hedef ilerlemesi     | Mevcut birikim / hedef tutarı × 100                 |

Bütçe durumları:

| Kullanım              | Durum      |
| --------------------- | ---------- |
| %80 ve altı           | `normal`   |
| %80 üzeri, %100 dahil | `warning`  |
| %100 üzeri            | `exceeded` |

Son üç aylık analiz, seçilen ayı referans alır ve yıl geçişlerini de kapsar. Örneğin Ocak 2027 seçildiğinde Kasım 2026, Aralık 2026 ve Ocak 2027 hesaplanır. Çubuk uzunlukları üç aylık dönemdeki en yüksek gelir veya gider tutarına göre ölçeklenir; harici grafik kütüphanesi kullanılmaz.

## Formlar ve doğrulama

Reactive Forms ile işlem, bütçe, hedef, birikim ve giriş formları yönetilir. Doğrulama yalnızca arayüzde değil, finansal servislerin iş kurallarında da uygulanır.

- Zorunlu alanlar ve yalnızca boşluk içeren açıklama/isim değerleri kontrol edilir.
- Sıfır, negatif, `NaN` ve sonsuz tutarlar reddedilir.
- Tarih formatı `YYYY-MM-DD`, ay formatı `YYYY-MM` olarak kontrol edilir.
- 30 Şubat gibi takvimde bulunmayan tarihler reddedilir.
- İşlem türü ile kategori uyumu grup seviyesinde doğrulanır.
- Route üzerinden gelen düzenleme ID'leri pozitif tam sayı olarak doğrulanır.
- Mükerrer aylık bütçeler ve hedef tutarını aşan birikimler engellenir.
- Form hataları kullanıcı etkileşimi ve gönderim durumuna göre gösterilir.

Ortak regex sabitleri, validator fonksiyonları ve utility'ler kod tekrarını azaltır. `tryFormat` pipe Türk lirasını iki ondalık basamakla, kategori pipe'ı teknik kategori anahtarlarını Türkçe etiketlerle biçimlendirir. Angular `DatePipe` ve `DecimalPipe` tarih ve yüzde gösterimlerinde kullanılır.

## Kalıcı veri yönetimi

`StorageService`, tarayıcı depolama işlemlerini ortak bir noktada toplar. Finansal servisler başlangıçta kayıtlı veriyi okur, yapısını doğrular ve geçerli kayıtları state'e yükler. Kayıt bulunmadığında örnek veriler kullanılır. Geçerli boş diziler korunur; tüm kayıtlar silindikten sonra örnek veriler otomatik olarak geri gelmez.

| localStorage anahtarı      | İçerik                   |
| -------------------------- | ------------------------ |
| `budget-flow.transactions` | Gelir ve gider kayıtları |
| `budget-flow.budgets`      | Aylık bütçeler           |
| `budget-flow.goals`        | Birikim hedefleri        |
| `budget-flow.auth`         | Demo oturum bilgisi      |
| `budget-flow.settings`     | Tema tercihi             |

Finansal servislerde geçersiz kayıtlı veri veya okuma hatası tespit edildiğinde mevcut kayıtların üzerine otomatik yazılmasını engelleyen koruma bulunur. Yazma hataları konsola kaydedilir.

## API entegrasyonu

Örnek kullanıcı listesi için aşağıdaki endpoint kullanılır:

```http
GET https://jsonplaceholder.typicode.com/users
```

`UserService`, `HttpClient.get<User[]>()` ile tipli observable döndürür. Kullanıcı ekranı `users`, `isLoading` ve `error` signal'larıyla arayüz durumunu yönetir. `finalize()` yüklenme durumunu sonlandırır; `takeUntilDestroyed()` component yok edildiğinde aboneliğin temizlenmesine yardımcı olur. Devam eden istek sırasında tekrar istek başlatılması engellenir.

Bu endpoint yalnızca örnek kullanıcı verileri içindir; finansal kayıtlar API'ye gönderilmez.

## Oturum yönetimi

Kullanıcı adıyla giriş yapıldığında `AuthService` oturum bilgisini localStorage'da saklar ve reaktif kullanıcı state'ini günceller. Header bu state üzerinden kullanıcı adını gösterir.

- `authGuard`: Oturumu olmayan kullanıcıyı giriş ekranına yönlendirir; ana layout ve child route'ları korur.
- `guestGuard`: Oturumu açık kullanıcıyı giriş ekranından Dashboard'a yönlendirir.
- Çıkış işlemi oturum kaydını ve kullanıcı state'ini temizler.

Bu yapı eğitim amaçlı istemci tarafı oturum simülasyonudur; gerçek kimlik doğrulama veya yetkilendirme sağlamaz.

## Tema ve kullanıcı deneyimi

- Açık ve koyu tema seçenekleri.
- CSS değişkenleri ve belge kökündeki `data-theme` attribute'u üzerinden uygulama genelinde tema yönetimi.
- Tema tercihinin sayfa yenilemesinden sonra korunması.
- Responsive sayfa ve navigasyon düzeni.
- Silme işlemlerinde ortak modal ve klavye iptal davranışı.
- Başarı ve hata durumlarında toast bildirimleri; otomatik kapanma.
- Boş liste, yüklenme ve hata durumları için ayrı arayüz mesajları.
- Türkçe kategori, tarih, tutar ve sayı biçimlendirmesi.
- CSS tabanlı ilerleme göstergeleri ve finansal karşılaştırma grafiği.

## Testler

Proje, Vitest ve Angular TestBed ile hazırlanan kapsamlı otomatik testler içerir. Servis iş kuralları, form doğrulamaları, reaktif state, DOM davranışı ve component entegrasyonları test edilir.

**Test çalıştırmasının sonucu:**

```text
Test Files  36 passed (36)
     Tests  1296 passed (1296)
```

| Test grubu                         | Test sayısı |
| ---------------------------------- | ----------: |
| Sayfalar ve formlar                |         548 |
| Servisler                          |         320 |
| Ortak component'ler ve layout      |         111 |
| Validator ve utility fonksiyonları |         231 |
| Pipe'lar                           |          45 |
| Guard'lar                          |           6 |
| Uygulama entegrasyonu              |          35 |
| **Toplam**                         |    **1296** |

Başlıca test senaryoları:

- CRUD işlemleri, geçersiz ID'ler ve bulunamayan kayıtlar.
- Pozitif tutar, kategori uyumu, tarih ve boşluk validasyonları.
- Filtreleme, state değişiklikleri ve DOM'un otomatik güncellenmesi.
- Aylık finansal hesaplamalar, negatif bakiye ve üç aylık analiz.
- Bütçe limitleri, mükerrer bütçe ve hedef birikim sınırları.
- localStorage okuma/yazma, hatalı veri ve boş kayıt durumları.
- Route guard'ları, yönlendirme ve demo oturum işlemleri.
- HTTP başarı/hata akışları, yüklenme durumu ve abonelik temizliği.
- Modal onayı, toast bildirimleri ve Türkçe pipe çıktıları.

Testlerin tamamının geçmesi kod kapsamının (coverage) %100 olduğu anlamına gelmez; ayrıca ölçülmüş coverage raporu sunulmamaktadır.

## Teknik kazanımlar

Bu proje kapsamında uygulanan başlıca Angular ve yazılım geliştirme pratikleri:

- Standalone component mimarisi ve dependency injection.
- Service tabanlı iş kuralları ve sorumlulukların ayrılması.
- Signals ile reaktif state ve `computed()` ile türetilmiş veriler.
- Signal tabanlı input/output ile component iletişimi.
- Modern template kontrol akışı (`@if`, `@for`).
- Reactive Forms, özel validator ve tip güvenli form girdileri.
- Routing, child route, route parametreleri, guard ve lazy loading.
- HttpClient, RxJS ve abonelik yaşam döngüsü.
- Custom pipe, locale yönetimi ve ortak utility fonksiyonları.
- Runtime veri doğrulaması, localStorage ve JSON serileştirme.
- Yeniden kullanılabilir UI component'leri ve kod tekrarını azaltan refactoring.
- Unit ve component entegrasyon testleriyle davranışların doğrulanması.

## Kapsam ve sınırlamalar

BudgetFlow, Angular mentörlük çalışması kapsamında geliştirilmiş istemci tarafı bir uygulamadır.

- Gerçek kullanıcı kimlik doğrulaması, backend ve veritabanı içermez.
- Finansal kayıtlar aynı tarayıcıdaki demo oturumları arasında paylaşılır; kullanıcı bazlı veri izolasyonu yoktur.
- Tarayıcı depolaması temizlendiğinde yerel kayıtlar kaybolabilir. Depolama hataları her durumda kullanıcıya ayrıca bildirilmez.
- Birikim hedefleri bağımsız takip kayıtlarıdır; hedefe para ekleme işlemi kendiliğinden gelir/gider kaydı oluşturmaz.
- Parasal hesaplamalar JavaScript `number` türünü kullanır; gerçek finansal sistemlere özgü kesin ondalık aritmetik uygulanmaz.
- NgRx, Angular Material, Firebase ve harici grafik kütüphaneleri kullanılmamıştır.

İleride gerçek backend entegrasyonu, kullanıcıya özel veri izolasyonu, güvenli kimlik doğrulama ve parasal hassasiyet yönetimi eklenebilir. Bunlar mevcut eğitim projesinin kapsamı dışındadır.
