import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import localeData from '../locales.json';
import { local } from './storage';

export type Locale = 'pt' | 'en';

interface LocalePack {
    label: string;
    available: boolean;
    strings: Record<string, string>;
    fanNames: Record<string, string>;
    fanDescriptions: Record<string, string>;
    winds: string[];
    tiles: {
        characters: string;
        circles: string;
        bamboo: string;
        wind: string;
        dragons: string[];
        flower: string;
        season: string;
    };
    banners: Record<string, string>;
    serverMessages: Record<string, string>;
}

interface I18nValue {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    languageLabels: { pt: string; en: string; zh: string };
    t: (key: string, values?: Record<string, string | number>) => string;
    fanName: (name: string) => string;
    fanDescription: (description: string) => string;
    windName: (wind: number) => string;
    tileName: (tile: number) => string;
    bannerText: (text: string) => string;
    serverMessage: (message: string) => string;
}

const locales = localeData as unknown as Record<string, LocalePack>;
const LocaleContext = createContext<I18nValue | null>(null);

function interpolate(template: string, values?: Record<string, string | number>) {
    return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values?.[key] ?? `{${key}}`));
}

export function I18nProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<Locale>(() => local.read('mj_language') === 'en' ? 'en' : 'pt');
    const pack = locales[locale];

    const setLocale = useCallback((next: Locale) => {
        local.write('mj_language', next);
        setLocaleState(next);
    }, []);

    const t = useCallback((key: string, values?: Record<string, string | number>) => {
        const message = pack.strings[key] ?? locales.pt!.strings[key] ?? key;
        return interpolate(message, values);
    }, [pack]);

    const fanName = useCallback((name: string) => {
        const dragonPungs = /^Trio de dragões ×(\d+)$/.exec(name);
        if (dragonPungs) return t('fan.dragonPungs', { count: dragonPungs[1]! });
        const seatFlowers = /^Flor do teu lugar ×(\d+)$/.exec(name);
        if (seatFlowers) return t('fan.seatFlowers', { count: seatFlowers[1]! });
        return pack.fanNames[name] ?? name;
    }, [pack, t]);

    const fanDescription = useCallback((description: string) => pack.fanDescriptions[description] ?? description, [pack]);
    const windName = useCallback((wind: number) => pack.winds[wind] ?? '', [pack]);
    const tileName = useCallback((tile: number) => {
        const tiles = pack.tiles;
        if (tile < 9) return `${tile + 1} ${tiles.characters}`;
        if (tile < 18) return `${tile - 8} ${tiles.circles}`;
        if (tile < 27) return `${tile - 17} ${tiles.bamboo}`;
        if (tile < 31) return interpolate(tiles.wind, { wind: windName(tile - 27) });
        if (tile < 34) return tiles.dragons[tile - 31] ?? '';
        if (tile < 38) return interpolate(tiles.flower, { number: tile - 33 });
        return interpolate(tiles.season, { number: tile - 37 });
    }, [pack, windName]);
    const bannerText = useCallback((text: string) => pack.banners[text] ?? text, [pack]);
    const serverMessage = useCallback((message: string) => {
        const missingTable = /^Mesa ([A-Z0-9]+) não encontrada\.$/.exec(message);
        if (missingTable) return t('server.tableNotFound', { code: missingTable[1]! });
        const key = pack.serverMessages[message];
        return key ? key : message;
    }, [pack, t]);

    useEffect(() => {
        document.documentElement.lang = locale === 'pt' ? 'pt' : 'en';
    }, [locale]);

    const value = useMemo<I18nValue>(() => ({
        locale,
        setLocale,
        languageLabels: {
            pt: locales.pt!.label,
            en: locales.en!.label,
            zh: locales['zh-CN']!.label,
        },
        t,
        fanName,
        fanDescription,
        windName,
        tileName,
        bannerText,
        serverMessage,
    }), [locale, setLocale, t, fanName, fanDescription, windName, tileName, bannerText, serverMessage]);

    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useI18n() {
    const value = useContext(LocaleContext);
    if (!value) throw new Error('useI18n must be used within I18nProvider');
    return value;
}