<div align="center">

# dsh-keyseam

**DSH के लिए होस्ट-साइड ज़ीरो-प्लेनटेक्स्ट क्रेडेंशियल सीम: द्वि-दिशात्मक होस्ट/प्लगइन बाइंडिंग, Windows कीरिंग चंकिंग और शून्य रनटाइम निर्भरता**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` के लिए निर्मित · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-secret-seam` · सेवा `perrylinkSecret`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **हिन्दी** · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## मुख्य विशेषताएँ

- **ज़ीरो-प्लेनटेक्स्ट `SecretLease` हैंडल**: पासवर्ड और टोकन केवल होस्ट सीमा के भीतर सीमित लीज़ हैंडल के रूप में रहते हैं; `toJSON()`, `toString()` और `util.inspect` हमेशा `[REDACTED:secretRef]` लौटाते हैं तथा एरर स्टैक से प्लेनटेक्स्ट हटाया जाता है।
- **द्वि-दिशात्मक कॉलर व होस्ट बाइंडिंग**: `acquireLease` कॉल पर `callerPluginId`, `targetHost` और `purpose` का कड़ा सत्यापन होता है।
- **Windows Credential Manager की 2,560-बाइट सीमा से पार**: डिफ़ॉल्ट `2048`-बाइट लॉसलेस चंकिंग से 4 KB+ प्रमाणपत्र और लंबे JSON टोकन सुरक्षित रूप से संग्रहीत होते हैं।
- **शून्य निर्भरता, शून्य नेटवर्क आउटबाउंड, शून्य `postinstall`**: `os-keyring`, 1Password CLI, Bitwarden CLI और `env-readonly` बैकएंड का समर्थन करता है तथा `dsh-mask` के लिए डायनामिक रिडैक्शन फ़िंगरप्रिंट प्रदान करता है।

## त्वरित शुरुआत

अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <name> add dsh-keyseam
```

इंस्टॉल के बाद बैकएंड स्थिति जाँचने के लिए `secret_check_health` और पंजीकृत संदर्भ मेटाडेटा देखने के लिए `secret_list_refs` चलाएँ।

## अंतर्निहित रीड-ओनली टूल्स

| टूल | उद्देश्य |
| --- | --- |
| `secret_list_refs` | बिना प्लेनटेक्स्ट उजागर किए पंजीकृत सीक्रेट संदर्भ, प्रदाता प्रकार और बाइंडिंग मेटाडेटा दिखाता है। |
| `secret_check_health` | डिफ़ॉल्ट सीक्रेट प्रदाता और Windows चंकिंग की तत्परता की जाँच करता है। |

## कॉन्फ़िगरेशन

| कुंजी | प्रकार | डिफ़ॉल्ट | विवरण |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `dsh-keyseam` प्लगइन को सक्षम या अक्षम करता है। |
| `defaultProvider` | `string` | `os-keyring` | डिफ़ॉल्ट क्रेडेंशियल बैकएंड (`os-keyring`, `env-readonly` या CLI प्रदाता)। |
| `windowsChunkBytes` | `number` | `2048` | Windows Credential Manager के 2,560-बाइट कैप से बचने हेतु चंक आकार (बाइट्स)। |
| `allowEnvFallback` | `boolean` | `true` | मुख्य प्रदाता में न मिलने पर रीड-ओनली एनवायरनमेंट वेरिएबल फ़ॉलबैक की अनुमति देता है। |
| `strictHostBinding` | `boolean` | `true` | `callerPluginId` / `targetHost` / `purpose` की सख्त बाइंडिंग जाँच लागू करता है। |

विस्तृत विकल्पों के लिए [docs/configuration.md](docs/configuration.md) देखें।

## इकोसिस्टम और सुरक्षा सीमा

- **Cordis सेवा प्रावधान**: `ctx.provide('perrylinkSecret', service)` द्वारा अन्य प्लगइन्स को सुरक्षित लीज़ और `dsh-mask` को डायनामिक फ़िंगरप्रिंट उपलब्ध कराता है।
- **द्वि-ट्रैक क्रेडेंशियल विभाजन**: PerryLink कनेक्टर (जैसे `dsh-sqlbox`) `dsh-keyseam` उपयोग करते हैं, जबकि `dsh-mcp-panel` DSH के मूल `${credential:REF}` का उपयोग करता है।

## विकास और लाइसेंस

```bash
pnpm run check
```

यह टाइपचेक, बिल्ड, यूनिट टेस्ट, `G1–G8` गेट और 11-भाषा README सिंक जाँच चलाता है। मार्केट विवरण के लिए [docs/MARKET-en.md](docs/MARKET-en.md) और लाइसेंस के लिए [LICENSE](LICENSE) देखें।
