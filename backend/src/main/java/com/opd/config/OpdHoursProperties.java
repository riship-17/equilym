package com.opd.config;

import java.time.LocalTime;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Bound from opd.* in application.properties. */
@ConfigurationProperties(prefix = "opd")
public class OpdHoursProperties {

    private Hours hours = new Hours();
    private int slotMinutes = 15;

    public Hours getHours() {
        return hours;
    }

    public void setHours(Hours hours) {
        this.hours = hours;
    }

    public int getSlotMinutes() {
        return slotMinutes;
    }

    public void setSlotMinutes(int slotMinutes) {
        this.slotMinutes = slotMinutes;
    }

    public LocalTime getStart() {
        return hours.getStart();
    }

    public LocalTime getEnd() {
        return hours.getEnd();
    }

    public static class Hours {

        private LocalTime start = LocalTime.of(8, 0);
        private LocalTime end = LocalTime.of(22, 0);

        public LocalTime getStart() {
            return start;
        }

        public void setStart(LocalTime start) {
            this.start = start;
        }

        public LocalTime getEnd() {
            return end;
        }

        public void setEnd(LocalTime end) {
            this.end = end;
        }
    }
}
