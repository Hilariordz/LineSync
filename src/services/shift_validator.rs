#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ShiftSchedule {
    start: u16,
    end: u16,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShiftError {
    InvalidFormat,
    InvalidTime,
    ZeroDuration,
}

impl ShiftSchedule {
    pub fn new(
        start_time: &str,
        end_time: &str,
    ) -> Result<Self, ShiftError> {
        let start = Self::parse_time(start_time)?;
        let end = Self::parse_time(end_time)?;

        if start == end {
            return Err(ShiftError::ZeroDuration);
        }

        Ok(Self { start, end })
    }

    fn parse_time(value: &str) -> Result<u16, ShiftError> {
        let value = value.trim();

        let (hours, minutes) = value
            .split_once(':')
            .ok_or(ShiftError::InvalidFormat)?;

        if hours.len() != 2
            || minutes.len() != 2
            || !hours.bytes().all(|byte| byte.is_ascii_digit())
            || !minutes.bytes().all(|byte| byte.is_ascii_digit())
        {
            return Err(ShiftError::InvalidFormat);
        }

        let hours = hours
            .parse::<u16>()
            .map_err(|_| ShiftError::InvalidFormat)?;

        let minutes = minutes
            .parse::<u16>()
            .map_err(|_| ShiftError::InvalidFormat)?;

        if hours > 23 || minutes > 59 {
            return Err(ShiftError::InvalidTime);
        }

        Ok(hours * 60 + minutes)
    }

    pub fn duration_minutes(&self) -> u16 {
        if self.end > self.start {
            self.end - self.start
        } else {
            1440 - self.start + self.end
        }
    }

    pub fn crosses_midnight(&self) -> bool {
        self.end < self.start
    }

    pub fn contains(&self, minute: u16) -> bool {
        if minute >= 1440 {
            return false;
        }

        if self.crosses_midnight() {
            minute >= self.start || minute < self.end
        } else {
            minute >= self.start && minute < self.end
        }
    }

    pub fn overlaps(&self, other: &Self) -> bool {
        self.contains(other.start) || other.contains(self.start)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calculates_day_shift_duration() {
        let shift = ShiftSchedule::new("06:00", "14:00").unwrap();

        assert_eq!(shift.duration_minutes(), 480);
        assert!(!shift.crosses_midnight());
    }

    #[test]
    fn calculates_night_shift_duration() {
        let shift = ShiftSchedule::new("22:00", "06:00").unwrap();

        assert_eq!(shift.duration_minutes(), 480);
        assert!(shift.crosses_midnight());
    }

    #[test]
    fn allows_consecutive_shifts() {
        let first = ShiftSchedule::new("06:00", "14:00").unwrap();
        let second = ShiftSchedule::new("14:00", "22:00").unwrap();

        assert!(!first.overlaps(&second));
    }

    #[test]
    fn detects_overlapping_shifts() {
        let first = ShiftSchedule::new("06:00", "14:00").unwrap();
        let second = ShiftSchedule::new("12:00", "20:00").unwrap();

        assert!(first.overlaps(&second));
    }

    #[test]
    fn detects_overnight_overlap() {
        let first = ShiftSchedule::new("22:00", "06:00").unwrap();
        let second = ShiftSchedule::new("05:00", "13:00").unwrap();

        assert!(first.overlaps(&second));
    }

    #[test]
    fn allows_shift_after_midnight_crossing() {
        let first = ShiftSchedule::new("22:00", "06:00").unwrap();
        let second = ShiftSchedule::new("06:00", "14:00").unwrap();

        assert!(!first.overlaps(&second));
    }

    #[test]
    fn rejects_zero_duration() {
        assert_eq!(
            ShiftSchedule::new("08:00", "08:00"),
            Err(ShiftError::ZeroDuration)
        );
    }

    #[test]
    fn rejects_invalid_time() {
        assert_eq!(
            ShiftSchedule::new("25:00", "08:00"),
            Err(ShiftError::InvalidTime)
        );
    }

    #[test]
    fn rejects_invalid_format() {
        assert_eq!(
            ShiftSchedule::new("6:00", "14:00"),
            Err(ShiftError::InvalidFormat)
        );
    }

    #[test]
    fn supports_twelve_hour_shifts() {
        let shift = ShiftSchedule::new("06:00", "18:00").unwrap();

        assert_eq!(shift.duration_minutes(), 720);
    }

    #[test]
    fn supports_fractional_hours() {
        let shift = ShiftSchedule::new("06:30", "14:45").unwrap();

        assert_eq!(shift.duration_minutes(), 495);
    }

    #[test]
    fn detects_identical_shifts() {
        let first = ShiftSchedule::new("06:00", "14:00").unwrap();
        let second = ShiftSchedule::new("06:00", "14:00").unwrap();

        assert!(first.overlaps(&second));
    }
}