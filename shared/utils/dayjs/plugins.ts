// @ts-nocheck
import dayjs from "dayjs";

declare module "dayjs" {
  interface Dayjs {
    toSQLFormat(): string;

    // utc
    utc(keepLocalTime?: boolean): Dayjs;

    local(): Dayjs;

    isUTC(): boolean;

    utcOffset(offset: number | string, keepLocalTime?: boolean): Dayjs;

    // relativeTime
    fromNow(withoutSuffix?: boolean): string;
    from(compared: ConfigType, withoutSuffix?: boolean): string;
    toNow(withoutSuffix?: boolean): string;
    to(compared: ConfigType, withoutSuffix?: boolean): string;

    // calendar
    calendar(referenceTime?: ConfigType, formats?: object): string;
  }

  // updateLocale
  export function updateLocale(
    localeName: string,
    customConfig: Record<string, unknown>,
  ): Record<string, unknown>;
}

dayjs.extend((_, dayjsClass) => {
  dayjsClass.prototype.toSQLFormat = function () {
    return this.format("YYYY-MM-DD HH:mm:ss");
  };
});

// constant.js
const SECONDS_A_MINUTE = 60;
const SECONDS_A_HOUR = SECONDS_A_MINUTE * 60;
const SECONDS_A_DAY = SECONDS_A_HOUR * 24;
const SECONDS_A_WEEK = SECONDS_A_DAY * 7;

const MILLISECONDS_A_SECOND = 1e3;
const MILLISECONDS_A_MINUTE = SECONDS_A_MINUTE * MILLISECONDS_A_SECOND;
const MILLISECONDS_A_HOUR = SECONDS_A_HOUR * MILLISECONDS_A_SECOND;
const MILLISECONDS_A_DAY = SECONDS_A_DAY * MILLISECONDS_A_SECOND;
const MILLISECONDS_A_WEEK = SECONDS_A_WEEK * MILLISECONDS_A_SECOND;

// English locales
const MS = "millisecond";
const S = "second";
const MIN = "minute";
const H = "hour";
const D = "day";
const W = "week";
const M = "month";
const Q = "quarter";
const Y = "year";
const DATE = "date";

const FORMAT_DEFAULT = "YYYY-MM-DDTHH:mm:ssZ";

const INVALID_DATE_STRING = "Invalid Date";

// regex
const REGEX_PARSE =
  /^(\d{4})[-/]?(\d{1,2})?[-/]?(\d{0,2})[Tt\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?$/;
const REGEX_FORMAT =
  /\[([^\]]+)]|Y{1,4}|M{1,4}|D{1,2}|d{1,4}|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS/g;

// utc.js
const REGEX_VALID_OFFSET_FORMAT = /[+-]\d\d(?::?\d\d)?/g;
const REGEX_OFFSET_HOURS_MINUTES_FORMAT = /([+-]|\d\d)/g;

function offsetFromString(value = "") {
  const offset = value.match(REGEX_VALID_OFFSET_FORMAT);

  if (!offset) {
    return null;
  }

  const [indicator, hoursOffset, minutesOffset] = `${offset[0]}`.match(
    REGEX_OFFSET_HOURS_MINUTES_FORMAT,
  ) || ["-", 0, 0];
  const totalOffsetInMinutes = +hoursOffset * 60 + +minutesOffset;

  if (totalOffsetInMinutes === 0) {
    return 0;
  }

  return indicator === "+" ? totalOffsetInMinutes : -totalOffsetInMinutes;
}

dayjs.extend((_option, Dayjs, dayjs) => {
  const proto = Dayjs.prototype;
  dayjs.utc = function (date) {
    const cfg = { date, utc: true, args: arguments }; // eslint-disable-line prefer-rest-params
    return new Dayjs(cfg); // eslint-disable-line no-use-before-define
  };

  proto.utc = function (keepLocalTime) {
    const ins = dayjs(this.toDate(), { locale: this.$L, utc: true });
    if (keepLocalTime) {
      return ins.add(this.utcOffset(), MIN);
    }
    return ins;
  };

  proto.local = function () {
    return dayjs(this.toDate(), { locale: this.$L, utc: false });
  };

  const oldParse = proto.parse;
  proto.parse = function (cfg) {
    if (cfg.utc) {
      this.$u = true;
    }
    if (!this.$utils().u(cfg.$offset)) {
      this.$offset = cfg.$offset;
    }
    oldParse.call(this, cfg);
  };

  const oldInit = proto.init;
  proto.init = function () {
    if (this.$u) {
      const { $d } = this;
      this.$y = $d.getUTCFullYear();
      this.$M = $d.getUTCMonth();
      this.$D = $d.getUTCDate();
      this.$W = $d.getUTCDay();
      this.$H = $d.getUTCHours();
      this.$m = $d.getUTCMinutes();
      this.$s = $d.getUTCSeconds();
      this.$ms = $d.getUTCMilliseconds();
    } else {
      oldInit.call(this);
    }
  };

  const oldUtcOffset = proto.utcOffset;
  proto.utcOffset = function (input, keepLocalTime) {
    const { u } = this.$utils();
    if (u(input)) {
      if (this.$u) {
        return 0;
      }
      if (!u(this.$offset)) {
        return this.$offset;
      }
      return oldUtcOffset.call(this);
    }
    if (typeof input === "string") {
      input = offsetFromString(input);
      if (input === null) {
        return this;
      }
    }
    const offset = Math.abs(input) <= 16 ? input * 60 : input;
    let ins = this;
    if (keepLocalTime) {
      ins.$offset = offset;
      ins.$u = input === 0;
      return ins;
    }
    if (input !== 0) {
      const localTimezoneOffset =
        this.$u ? this.toDate().getTimezoneOffset() : -1 * this.utcOffset();
      ins = this.local().add(offset + localTimezoneOffset, MIN);
      ins.$offset = offset;
      ins.$x.$localOffset = localTimezoneOffset;
    } else {
      ins = this.utc();
    }
    return ins;
  };

  const oldFormat = proto.format;
  const UTC_FORMAT_DEFAULT = "YYYY-MM-DDTHH:mm:ss[Z]";
  proto.format = function (formatStr) {
    const str = formatStr || (this.$u ? UTC_FORMAT_DEFAULT : "");
    return oldFormat.call(this, str);
  };

  proto.valueOf = function () {
    const addedOffset =
      !this.$utils().u(this.$offset) ?
        this.$offset + (this.$x.$localOffset || this.$d.getTimezoneOffset())
      : 0;
    return this.$d.valueOf() - addedOffset * MILLISECONDS_A_MINUTE;
  };

  proto.isUTC = function () {
    return !!this.$u;
  };

  proto.toISOString = function () {
    return this.toDate().toISOString();
  };

  proto.toString = function () {
    return this.toDate().toUTCString();
  };

  const oldToDate = proto.toDate;
  proto.toDate = function (type) {
    if (type === "s" && this.$offset) {
      return dayjs(this.format("YYYY-MM-DD HH:mm:ss:SSS")).toDate();
    }
    return oldToDate.call(this);
  };
  const oldDiff = proto.diff;
  proto.diff = function (input, units, float) {
    if (input && this.$u === input.$u) {
      return oldDiff.call(this, input, units, float);
    }
    const localThis = this.local();
    const localInput = dayjs(input).local();
    return oldDiff.call(localThis, localInput, units, float);
  };
});

// relativeTime.js
const C = {
  SECONDS_A_MINUTE,
  SECONDS_A_HOUR,
  SECONDS_A_DAY,
  SECONDS_A_WEEK,

  MILLISECONDS_A_SECOND,
  MILLISECONDS_A_MINUTE,
  MILLISECONDS_A_HOUR,
  MILLISECONDS_A_DAY,
  MILLISECONDS_A_WEEK,

  // English locales
  MS,
  S,
  MIN,
  H,
  D,
  W,
  M,
  Q,
  Y,
  DATE,

  FORMAT_DEFAULT,

  INVALID_DATE_STRING,

  // regex
  REGEX_PARSE,
  REGEX_FORMAT,
};

dayjs.extend((o, c, d) => {
  o = o || {};
  const proto = c.prototype;
  const relObj = {
    future: "in %s",
    past: "%s ago",
    s: "a few seconds",
    m: "a minute",
    mm: "%d minutes",
    h: "an hour",
    hh: "%d hours",
    d: "a day",
    dd: "%d days",
    M: "a month",
    MM: "%d months",
    y: "a year",
    yy: "%d years",
  };
  d.en.relativeTime = relObj;
  proto.fromToBase = (input, withoutSuffix, instance, isFrom, postFormat) => {
    const loc = instance.$locale().relativeTime || relObj;
    const T = o.thresholds || [
      { l: "s", r: 44, d: C.S },
      { l: "m", r: 89 },
      { l: "mm", r: 44, d: C.MIN },
      { l: "h", r: 89 },
      { l: "hh", r: 21, d: C.H },
      { l: "d", r: 35 },
      { l: "dd", r: 25, d: C.D },
      { l: "M", r: 45 },
      { l: "MM", r: 10, d: C.M },
      { l: "y", r: 17 },
      { l: "yy", d: C.Y },
    ];
    const Tl = T.length;
    let result;
    let out;
    let isFuture;

    for (let i = 0; i < Tl; i += 1) {
      let t = T[i];
      if (t.d) {
        result =
          isFrom ?
            d(input).diff(instance, t.d, true)
          : instance.diff(input, t.d, true);
      }
      let abs = (o.rounding || Math.round)(Math.abs(result));
      isFuture = result > 0;
      if (abs <= t.r || !t.r) {
        if (abs <= 1 && i > 0) t = T[i - 1]; // 1 minutes -> a minute, 0 seconds -> 0 second
        const format = loc[t.l];
        if (postFormat) {
          abs = postFormat(`${abs}`);
        }
        if (typeof format === "string") {
          out = format.replace("%d", abs);
        } else {
          out = format(abs, withoutSuffix, t.l, isFuture);
        }
        break;
      }
    }
    if (withoutSuffix) return out;
    const pastOrFuture = isFuture ? loc.future : loc.past;
    if (typeof pastOrFuture === "function") {
      return pastOrFuture(out);
    }
    return pastOrFuture.replace("%s", out);
  };

  function fromTo(input, withoutSuffix, instance, isFrom) {
    return proto.fromToBase(input, withoutSuffix, instance, isFrom);
  }

  proto.to = function (input, withoutSuffix) {
    return fromTo(input, withoutSuffix, this, true);
  };
  proto.from = function (input, withoutSuffix) {
    return fromTo(input, withoutSuffix, this);
  };

  const makeNow = (thisDay) => (thisDay.$u ? d.utc() : d());

  proto.toNow = function (withoutSuffix) {
    return this.to(makeNow(this), withoutSuffix);
  };
  proto.fromNow = function (withoutSuffix) {
    return this.from(makeNow(this), withoutSuffix);
  };
});

dayjs.extend((option, Dayjs, dayjs) => {
  dayjs.updateLocale = function (locale, customConfig) {
    const localeList = dayjs.Ls;
    const localeConfig = localeList[locale];
    if (!localeConfig) return;
    const customConfigKeys = customConfig ? Object.keys(customConfig) : [];
    customConfigKeys.forEach((c) => {
      localeConfig[c] = customConfig[c];
    });
    return localeConfig; // eslint-disable-line consistent-return
  };
});

dayjs.extend((o, c, d) => {
  const LT = "h:mm A";
  const L = "MM/DD/YYYY";
  const calendarFormat = {
    lastDay: `[Yesterday at] ${LT}`,
    sameDay: `[Today at] ${LT}`,
    nextDay: `[Tomorrow at] ${LT}`,
    nextWeek: `dddd [at] ${LT}`,
    lastWeek: `[Last] dddd [at] ${LT}`,
    sameElse: L,
  };
  const proto = c.prototype;
  proto.calendar = function (referenceTime, formats) {
    const format = formats || this.$locale().calendar || calendarFormat;
    const referenceStartOfDay = d(referenceTime || undefined).startOf("d");
    const diff = this.diff(referenceStartOfDay, "d", true);
    const sameElse = "sameElse";
    /* eslint-disable no-nested-ternary */
    const retVal =
      diff < -6 ? sameElse
      : diff < -1 ? "lastWeek"
      : diff < 0 ? "lastDay"
      : diff < 1 ? "sameDay"
      : diff < 2 ? "nextDay"
      : diff < 7 ? "nextWeek"
      : sameElse;
    /* eslint-enable no-nested-ternary */
    const currentFormat = format[retVal] || calendarFormat[retVal];
    if (typeof currentFormat === "function") {
      return currentFormat.call(this, d());
    }
    return this.format(currentFormat);
  };
});

export default dayjs;
