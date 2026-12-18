package com.example.Rentify.service;

import com.example.Rentify.entity.Car;
import com.example.Rentify.repo.CarRepo;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class SampleFleetInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(SampleFleetInitializer.class);

    private static final List<SampleCar> SAMPLE_CARS = List.of(
            new SampleCar("XUV700", "Mahindra", "SUV", "Diesel", "Automatic", 1600, 8000, 48000,
                    "A spacious, feature-rich SUV for comfortable family trips.",
                    "1504215680853-026ed2a45def"),
            new SampleCar("Fortuner", "Toyota", "SUV", "Diesel", "Automatic", 2500, 12500, 75000,
                    "A capable full-size SUV ready for long drives and weekend escapes.",
                    "1519641471654-76ce0107ad1b"),
            new SampleCar("Creta", "Hyundai", "SUV", "Petrol", "Automatic", 1300, 6500, 39000,
                    "A versatile compact SUV with a comfortable cabin for city and highway travel.",
                    "1533473359331-0135ef1b58bf"),
            new SampleCar("Harrier", "Tata", "SUV", "Diesel", "Automatic", 1500, 7500, 45000,
                    "A confident, roomy SUV designed for relaxed journeys.",
                    "1549317661-bd32c8ce0db2"),
            new SampleCar("Seltos", "Kia", "SUV", "Petrol", "Automatic", 1400, 7000, 42000,
                    "A stylish compact SUV with a practical and comfortable interior.",
                    "1550355291-bbee04a92027"),
            new SampleCar("City", "Honda", "Sedan", "Petrol", "Automatic", 1000, 5000, 30000,
                    "A refined sedan offering a smooth drive for everyday plans.",
                    "1494976388531-d1058494cdd8"),
            new SampleCar("Camry", "Toyota", "Sedan", "Hybrid", "Automatic", 2300, 11500, 69000,
                    "A premium hybrid sedan with a quiet, spacious cabin.",
                    "1489824904134-891ab64532f1"),
            new SampleCar("Verna", "Hyundai", "Sedan", "Petrol", "Automatic", 900, 4500, 27000,
                    "A modern sedan suited to business travel and city drives.",
                    "1542362567-b07e54358753"),
            new SampleCar("Slavia", "Skoda", "Sedan", "Petrol", "Automatic", 1000, 5000, 30000,
                    "A composed sedan with generous space for longer journeys.",
                    "1544829099-b9a0c07fad1a"),
            new SampleCar("Virtus", "Volkswagen", "Sedan", "Petrol", "Automatic", 1100, 5500, 33000,
                    "A practical sedan offering a balanced and comfortable ride.",
                    "1525609004556-c46c7d6cf023"),
            new SampleCar("911 Carrera", "Porsche", "Sports", "Petrol", "Automatic", 12000, 60000, 360000,
                    "An iconic sports car for a memorable special-occasion drive.",
                    "1503376780353-7e6692767b70"),
            new SampleCar("Z4 Roadster", "BMW", "Sports", "Petrol", "Automatic", 10000, 50000, 300000,
                    "A two-seat roadster made for open-air weekend drives.",
                    "1502161254066-6c74afbf07aa"),
            new SampleCar("Mustang GT", "Ford", "Sports", "Petrol", "Automatic", 9000, 45000, 270000,
                    "A powerful grand-tourer with unmistakable road presence.",
                    "1492144534655-ae79c964c9d7"),
            new SampleCar("Corvette Stingray", "Chevrolet", "Sports", "Petrol", "Automatic", 14000, 70000, 420000,
                    "A high-performance sports car for an unforgettable drive.",
                    "1552519507-da3b142c6e3d"),
            new SampleCar("R8 Coupe", "Audi", "Sports", "Petrol", "Automatic", 18000, 90000, 540000,
                    "A dramatic performance coupe built for special journeys.",
                    "1542282088-72c9c27ed0cd"),
            new SampleCar("E-Class", "Mercedes-Benz", "Luxury", "Diesel", "Automatic", 7000, 35000, 210000,
                    "A premium executive sedan with a calm, comfortable ride.",
                    "1506015391300-4802dc74de2e"),
            new SampleCar("5 Series", "BMW", "Luxury", "Diesel", "Automatic", 7500, 37500, 225000,
                    "A refined executive sedan for business and leisure travel.",
                    "1511919884226-fd3cad34687c"),
            new SampleCar("A6", "Audi", "Luxury", "Petrol", "Automatic", 6500, 32500, 195000,
                    "A spacious luxury sedan with a polished, comfortable interior.",
                    "1551830820-330a71b99659"),
            new SampleCar("ES 300h", "Lexus", "Luxury", "Hybrid", "Automatic", 7000, 35000, 210000,
                    "A quiet hybrid luxury sedan suited to a relaxed city commute.",
                    "1563720223185-11003d516935"),
            new SampleCar("S90", "Volvo", "Luxury", "Petrol", "Automatic", 6000, 30000, 180000,
                    "A Scandinavian luxury sedan with a spacious, understated cabin.",
                    "1562911791-c7a97b729ec5"),
            new SampleCar("Swift", "Maruti Suzuki", "Hatchback", "Petrol", "Manual", 500, 2500, 15000,
                    "A nimble hatchback that makes getting around town easy.",
                    "1493238792000-8113f958d0c3"),
            new SampleCar("i20", "Hyundai", "Hatchback", "Petrol", "Automatic", 600, 3000, 18000,
                    "A comfortable city hatchback with a thoughtfully designed cabin.",
                    "1570125909232-eb263c188f7e"),
            new SampleCar("Altroz", "Tata", "Hatchback", "Petrol", "Manual", 550, 2750, 16500,
                    "A practical hatchback for daily commutes and short getaways.",
                    "1571607388263-1044f9ea01dd"),
            new SampleCar("Polo", "Volkswagen", "Hatchback", "Petrol", "Automatic", 600, 3000, 18000,
                    "A compact hatchback offering a composed drive around the city.",
                    "1580273916550-e323be2ae537"),
            new SampleCar("Glanza", "Toyota", "Hatchback", "Petrol", "Automatic", 550, 2750, 16500,
                    "An easy-to-drive hatchback with room for everyday essentials.",
                    "1590362891991-f776e747a588"));

    private final CarRepo carRepo;

    public SampleFleetInitializer(CarRepo carRepo) {
        this.carRepo = carRepo;
    }

    @Override
    public void run(String... args) {
        Set<String> existingCars = carRepo.findAll().stream()
                .map(car -> carKey(car.getBrand(), car.getName()))
                .collect(Collectors.toSet());
        List<Car> newCars = new ArrayList<>();

        for (SampleCar sample : SAMPLE_CARS) {
            if (!existingCars.add(carKey(sample.brand(), sample.name()))) {
                continue;
            }

            Car car = new Car();
            car.setName(sample.name());
            car.setBrand(sample.brand());
            car.setCategory(sample.category());
            car.setFuelType(sample.fuelType());
            car.setTransmission(sample.transmission());
            car.setHourlyRate(BigDecimal.valueOf(sample.hourlyRate()));
            car.setDailyRate(BigDecimal.valueOf(sample.dailyRate()));
            car.setWeeklyRate(BigDecimal.valueOf(sample.weeklyRate()));
            car.setDescription(sample.description());
            car.setImageUrl("https://images.unsplash.com/photo-" + sample.imageId()
                    + "?auto=format&fit=crop&w=1200&q=85");
            car.setAvailable(true);
            newCars.add(car);
        }

        if (!newCars.isEmpty()) {
            carRepo.saveAll(newCars);
            logger.info("Added {} sample cars to the Rentify fleet.", newCars.size());
        }
    }

    private static String carKey(String brand, String name) {
        return (brand + "|" + name).toLowerCase(Locale.ROOT);
    }

    private record SampleCar(
            String name,
            String brand,
            String category,
            String fuelType,
            String transmission,
            long hourlyRate,
            long dailyRate,
            long weeklyRate,
            String description,
            String imageId) {
    }
}
