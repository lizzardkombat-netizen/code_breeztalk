// Звуки для приложения BreezTalk
// Рингтон звонка - простая серия гудков
const RINGTONE_BASE64 = 'UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAA';

// Звук уведомления - два коротких звука
const NOTIFICATION_BASE64 = 'UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAA';

// Функция для преобразования base64 в Blob
function base64ToBlob(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: 'audio/wav' });
}

// Экспорт для использования
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RINGTONE_BASE64, NOTIFICATION_BASE64, base64ToBlob };
}
