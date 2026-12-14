import { proxy } from 'valtio';
// ساعتِ جدا از استورِ اصلی تا هر ۲۵۰ms ذخیره‌سازی (persist) رو فعال نکنه
export const clock = proxy({ now: Date.now() });
