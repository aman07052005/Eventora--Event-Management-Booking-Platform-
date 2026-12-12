const categories = [
    { name: 'Technology', organizer: 'Northstar Labs', titles: ['Build Together: React Summit', 'Future of Open Source', 'Design Systems in Practice', 'Cloud Native Community Day', 'Product Engineering Forum'], description: 'A practical gathering for curious builders, with guided discussions, small group sessions, and time to meet peers.' },
    { name: 'Music', organizer: 'Afterglow Collective', titles: ['Neon Nights Music Festival', 'Afterglow Sessions', 'City Sounds Live', 'Indie by the River', 'The Listening Room'], description: 'An evening of live performances, thoughtful sound, and a welcoming audience in an intimate city venue.' },
    { name: 'Business', organizer: 'Common Ground Studio', titles: ['The Founders Exchange', 'Small Business Forward', 'Creative Commerce Forum', 'Ideas into Impact', 'Next Chapter: Leadership'], description: 'A focused exchange for independent founders and working teams, with useful conversations and practical takeaways.' },
    { name: 'Art', organizer: 'Open Frame Arts', titles: ['Open Studio Weekend', 'Lines & Light Exhibition', 'The New Image Makers', 'Art After Hours', 'Objects with Stories'], description: 'Meet artists, explore new work, and take part in a guided look at how creative practices are changing.' },
    { name: 'Food & Drink', organizer: 'Gather Table', titles: ['Market Table: Seasonal Cooking', 'The Neighborhood Supper', 'Coffee, Carefully', 'Street Food Stories', 'A Taste of the Coast'], description: 'A relaxed food experience featuring local ingredients, independent makers, and stories from the people behind each plate.' },
    { name: 'Sports', organizer: 'Playfield Society', titles: ['Community Run Club', 'Climb Together', 'Saturday on the Court', 'Move in the Park', 'The Friendly Five-a-Side'], description: 'A welcoming, all-levels session built around movement, learning, and friendly competition.' },
    { name: 'Wellness', organizer: 'Stillday Practice', titles: ['Morning Reset', 'Mindful Movement Workshop', 'A Day Outdoors', 'Rest & Restore', 'The Slow Sunday'], description: 'A considered pause in a busy week, with gentle guided practices and time to reconnect with your own pace.' },
    { name: 'Education', organizer: 'Curiosity Works', titles: ['Curious Minds Lecture', 'Write Your First Story', 'Practical Photography Lab', 'Learn by Making', 'The Community Classroom'], description: 'A hands-on learning session designed to make a new subject approachable through demonstrations and practice.' },
    { name: 'Community', organizer: 'Local Loop', titles: ['Neighborhood Garden Day', 'Meet Your Makers', 'Community Repair Cafe', 'Stories from Here', 'The Local Good Fair'], description: 'Neighbors and local makers come together to share skills, stories, and small ideas that improve everyday life.' },
    { name: 'Travel', organizer: 'Near & Far Club', titles: ['A Walk through Old Town', 'Weekend by the Water', 'Hidden Corners: City Walk', 'Trail Notes & Tea', 'The Slow Travel Social'], description: 'A small-group local exploration led at an easy pace, with time for history, conversation, and unhurried discovery.' },
    { name: 'Gaming & Esports', organizer: 'SideQuest Arena', titles: ['Nexus Gaming Championship', 'Valor Arena Invitational', 'Indie Game Developers Expo', 'PixelVerse Gaming Festival', 'Competitive Gaming Community Cup'], description: 'A fictional showcase of competitive play and independent game making, with live matches, creator conversations, and hands-on stations.' },
    { name: 'Fashion & Design', organizer: 'Form & Thread', titles: ['Urban Fashion Week', 'Sustainable Fashion Showcase', 'Textile and Design Collective', 'Emerging Designers Exhibition', 'Contemporary Style Forum'], description: 'An editorial look at emerging design, material choices, and the people shaping a more thoughtful creative industry.' },
    { name: 'Science & Astronomy', organizer: 'Orbit & Oak', titles: ['Night Sky Discovery', 'Space Exploration Expo', 'Science Beyond Boundaries', 'Astronomy and Telescope Experience', 'Future Science Symposium'], description: 'An accessible evening of observation and ideas, bringing curious people together to explore the science behind our changing view of the universe.' },
    { name: 'Environment & Sustainability', organizer: 'Greenline Assembly', titles: ['Green Future Summit', 'Sustainable Living Festival', 'Climate Action Forum', 'Renewable Energy Exhibition', 'Earth and Nature Community Fair'], description: 'A practical forum for local solutions, everyday sustainability, and evidence-based conversations about the environment.' },
    { name: 'Literature & Poetry', organizer: 'Margin House', titles: ['City Literature Festival', 'Poetry Under the Stars', 'Modern Writers Collective', 'Stories and Conversations', 'Book Lovers Convention'], description: 'Writers and readers gather for close readings, new work, and conversations about the stories that stay with us.' },
    { name: 'Photography & Cinematography', organizer: 'Frame by Frame Society', titles: ['Beyond the Lens', 'Visual Storytelling Festival', 'Cinematic Perspectives Workshop', 'Street Photography Collective', 'Documentary Filmmakers Forum'], description: 'A visual storytelling lab for photographers and filmmakers, with practical sessions on framing, light, editing, and ethical documentary practice.' },
    { name: 'Automobile & Mobility', organizer: 'Motion Commons', titles: ['Future Mobility Expo', 'Electric Vehicle Showcase', 'Classic Automobile Exhibition', 'Automotive Innovation Summit', 'Urban Mobility Forum'], description: 'A grounded look at how people and goods move, from engineering ideas to the design choices shaping future streets.' },
    { name: 'Community & Social Impact', organizer: 'Civic Futures Circle', titles: ['Community Changemakers Summit', 'Volunteer Connect', 'Social Innovation Forum', 'Youth Impact Convention', 'Community Creativity Festival'], description: 'A practical meeting point for community organizers, volunteers, and young leaders sharing ideas that can be put into action.' },
    { name: 'Family & Recreation', organizer: 'Playtime Assembly', titles: ['Family Fun Carnival', 'Creative Discovery Weekend', 'Board Games and Puzzle Festival', 'Weekend Makers Market', 'Interactive Science Carnival'], description: 'A welcoming day for families to play, make, experiment, and discover something new together.' },
    { name: 'Comedy & Performing Arts', organizer: 'Good Evening Theatre', titles: ['The Comedy Collective', 'Stand-Up Spotlight', 'Improv Theatre Festival', 'Spoken Word and Performance Night', 'City Performing Arts Showcase'], description: 'A lively evening of comedy and performance from fictional local artists, designed for a close audience and a shared laugh.' }
];

const cities = ['New Delhi', 'Gurugram', 'Noida', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Jaipur', 'Chandigarh', 'Chennai', 'Ahmedabad', 'Kolkata', 'Lucknow', 'Kochi', 'Indore', 'Dehradun', 'Bhubaneswar', 'Surat', 'Nagpur', 'Bhopal'];
const venues = ['The Assembly Hall', 'Riverside Studio', 'Civic Arts Centre', 'The Foundry', 'Harbour House', 'Garden Room', 'North Block', 'Open Frame', 'The Exchange', 'Courtyard Works'];
const extraPrices = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 149, 199, 249, 299, 349, 399, 449, 499, 129, 279, 99, 159, 219, 269, 319, 369, 419, 469, 199, 399, 599, 699, 799, 899, 999, 1099, 1199, 1299, 1399, 1499, 549, 649, 749, 849, 949, 1699, 1999, 2499, 2999, 3999];

function dateAtOffset(days, base = new Date()) {
    const date = new Date(base);
    date.setUTCDate(date.getUTCDate() + days);
    date.setUTCHours(18, 0, 0, 0);
    return date;
}

function eventDateAtOffset(days, category, slot, base = new Date()) {
    const date = new Date(base);
    date.setUTCDate(date.getUTCDate() + days);
    const name = category.name.toLowerCase();
    let hour = 10;
    let minute = 0;
    if (name.includes('music') || name.includes('comedy') || name.includes('performing') || name === 'art') { hour = 19; minute = slot % 2 ? 0 : 30; }
    else if (name === 'sports' || name === 'wellness') { hour = 7; minute = slot % 2 ? 30 : 0; }
    else if (name.includes('food')) { hour = 17; minute = slot % 2 ? 30 : 0; }
    else if (name.includes('community') || name === 'family & recreation') { hour = 10 + (slot % 2); minute = 0; }
    else { hour = 9 + (slot % 4) * 2; minute = slot % 2 ? 30 : 0; }
    // The source time is India Standard Time; Date stores the same instant in UTC.
    date.setUTCHours(hour - 5, minute - 30, 0, 0);
    return date;
}

function eventRecord(category, categoryIndex, slot, extra = false, seedDate = new Date()) {
    const city = cities[(categoryIndex * 5 + slot * 3) % cities.length];
    const venue = venues[(categoryIndex + slot) % venues.length];
    const title = category.titles[slot];
    const demoId = `eventora-demo-${String(categoryIndex + 1).padStart(2, '0')}-${String(slot + 1).padStart(2, '0')}`;
    let eventDate;
    let totalSeats;
    let ticketPrice;
    let seedKind = 'upcoming';

    if (!extra) {
        eventDate = eventDateAtOffset(30 + categoryIndex * 4 + slot * 7, category, slot, seedDate);
        totalSeats = [120, 80, 150, 60, 100][slot];
        ticketPrice = [0, 250, 600, 1200, 1800][(slot + categoryIndex) % 5];
    } else {
        const newIndex = (categoryIndex - 10) * 5 + slot;
        const completed = newIndex < 15;
        const soldOut = newIndex >= 15 && newIndex < 25;
        seedKind = completed ? 'completed' : soldOut ? 'sold_out' : 'upcoming';
        eventDate = completed
            ? eventDateAtOffset(-30 - (newIndex % 15), category, slot, seedDate)
            : eventDateAtOffset(30 + ((newIndex - 15) * 3), category, slot, seedDate);
        totalSeats = soldOut ? 20 : [80, 100, 120, 150, 90][slot];
        ticketPrice = extraPrices[newIndex % extraPrices.length];
    }

    const endDate = new Date(eventDate.getTime() + 3 * 60 * 60 * 1000);
    return {
        demoId, title,
        description: `${title} is a fictional Eventora demonstration gathering hosted by ${category.organizer}. ${category.description} The schedule includes a welcome, guided sessions, and informal time to meet other attendees. This listing is demonstration content, not a verified real-world event.`,
        date: eventDate, endDate, venue, city, location: `${venue}, ${city}`,
        organizer: category.organizer, category: category.name,
        totalSeats, availableSeats: totalSeats,
        ticketPrice, status: 'scheduled',
        image: `/images/events/${demoId}.svg`,
        seedKind
    };
}

const seedDate = new Date();
const demoEvents = categories.slice(0, 10).flatMap((category, categoryIndex) => category.titles.map((_, slot) => eventRecord(category, categoryIndex, slot, false, seedDate)));
const addedEvents = categories.slice(10).flatMap((category, offset) => category.titles.map((_, slot) => eventRecord(category, offset + 10, slot, true, seedDate)));
const allDemoEvents = [...demoEvents, ...addedEvents];

const demoUserNames = [
    'Aarav Mehta', 'Anaya Sharma', 'Vihaan Rao', 'Aditi Nair', 'Kabir Shah', 'Saanvi Iyer', 'Arjun Das', 'Mira Kapoor', 'Ishaan Verma', 'Diya Menon',
    'Reyansh Gupta', 'Myra Joshi', 'Advait Kulkarni', 'Kiara Bose', 'Rohan Khanna', 'Tara Reddy', 'Dev Malhotra', 'Ira Banerjee', 'Neil Fernandes', 'Avni Patel',
    'Samar Bhat', 'Nisha Sethi', 'Kunal Roy', 'Leela Pillai', 'Parth Desai', 'Zoya Mirza', 'Manav Jain', 'Tia Chawla', 'Ritvik Sen', 'Rhea Dutta'
];
const demoUsers = Array.from({ length: 120 }, (_, index) => ({
    demoId: `eventora-demo-user-${String(index + 1).padStart(3, '0')}`,
    name: demoUserNames[index % demoUserNames.length] + (index >= demoUserNames.length ? ` ${Math.floor(index / demoUserNames.length) + 1}` : ''),
    email: `attendee.${String(index + 1).padStart(3, '0')}@example.test`,
    role: 'user', isVerified: false, isDemo: true
}));

function generateDemoBookings(events = allDemoEvents, users = demoUsers, seed = seedDate) {
    const reservations = [];
    const pushBookings = (event, eventIndex, statuses, firstCounter) => {
        statuses.forEach((status, slot) => {
            const quantity = (event.seedKind === 'sold_out' || (status !== 'cancelled' && slot % 4 === 0)) ? 1 : 1 + ((eventIndex + slot) % 3);
            const desiredDaysAgo = 1 + ((eventIndex * 29 + slot * 17) % 180);
            let bookedAt = dateAtOffset(-desiredDaysAgo, seed);
            if (bookedAt >= event.date) bookedAt = new Date(event.date.getTime() - (1 + (slot % 14)) * 86400000);
            const approvedAt = status === 'confirmed' ? new Date(bookedAt.getTime() + Math.min(86400000, Math.max(1000, (event.date - bookedAt) / 5))) : undefined;
            const cancelledAt = status === 'cancelled' ? new Date(bookedAt.getTime() + 3600000) : undefined;
            reservations.push({
                demoId: `eventora-demo-booking-${String(firstCounter + slot + 1).padStart(4, '0')}`,
                userDemoId: users[(eventIndex * 17 + slot * 13) % users.length].demoId,
                eventDemoId: event.demoId,
                quantity, status,
                paymentStatus: 'not_paid',
                amount: event.ticketPrice * quantity,
                bookedAt,
                ...(approvedAt ? { approvedAt } : {}),
                ...(cancelledAt ? { cancelledAt } : {})
            });
        });
        return firstCounter + statuses.length;
    };

    let count = 0;
    for (let i = 0; i < events.length; i += 1) {
        const event = events[i];
        if (event.seedKind === 'sold_out') {
            const index = i - 50;
            const statuses = [...Array(15).fill('confirmed'), ...Array(5).fill('pending')];
            count = pushBookings(event, index, statuses, count);
        } else if (event.seedKind === 'completed') {
            const statuses = ['confirmed', 'confirmed', 'cancelled'];
            count = pushBookings(event, i - 50, statuses, count);
        }
    }

    const bookable = events.filter((event) => event.seedKind === 'upcoming');
    const remainingStatuses = [...Array(170).fill('confirmed'), ...Array(50).fill('pending'), ...Array(35).fill('cancelled')];
    for (let i = remainingStatuses.length - 1; i > 0; i -= 1) {
        const j = (i * 37 + 19) % (i + 1);
        [remainingStatuses[i], remainingStatuses[j]] = [remainingStatuses[j], remainingStatuses[i]];
    }
    const byEvent = bookable.map(() => []);
    remainingStatuses.forEach((status, index) => byEvent[index % bookable.length].push(status));
    bookable.forEach((event, index) => { count = pushBookings(event, index, byEvent[index], count); });
    return reservations;
}

const demoBookings = generateDemoBookings();
const initialReservedSeats = new Map();
for (const booking of demoBookings) {
    if (booking.status === 'confirmed' || booking.status === 'pending') initialReservedSeats.set(booking.eventDemoId, (initialReservedSeats.get(booking.eventDemoId) || 0) + booking.quantity);
}
for (const event of allDemoEvents) event.availableSeats = event.totalSeats - (initialReservedSeats.get(event.demoId) || 0);

function validateDemoData() {
    const eventsByCategory = new Map();
    const cityCounts = new Map();
    const ids = new Set();
    for (const event of allDemoEvents) {
        eventsByCategory.set(event.category, (eventsByCategory.get(event.category) || 0) + 1);
        cityCounts.set(event.city, (cityCounts.get(event.city) || 0) + 1);
        if (ids.has(event.demoId)) throw new Error(`Duplicate demo event ID: ${event.demoId}`);
        ids.add(event.demoId);
        if (event.availableSeats < 0 || event.availableSeats > event.totalSeats || event.ticketPrice < 0 || !Number.isFinite(event.date.getTime())) throw new Error(`Invalid demo event fields: ${event.demoId}`);
    }
    if (allDemoEvents.length !== 100 || eventsByCategory.size !== 20 || [...eventsByCategory.values()].some((count) => count !== 5)) throw new Error('Expected 100 events in 20 categories with five per category');
    if ([...cityCounts.values()].some((count) => count !== 5)) throw new Error('Expected five demonstration events in each of 20 cities');
    const originalPriceCounts = [0, 250, 600, 1200, 1800].map((price) => demoEvents.filter((event) => event.ticketPrice === price).length);
    if (originalPriceCounts.some((count) => count !== 10)) throw new Error('Original event price distribution changed');
    const added = addedEvents;
    const addedPriceCounts = {
        free: added.filter((event) => event.ticketPrice === 0).length,
        under500: added.filter((event) => event.ticketPrice >= 99 && event.ticketPrice <= 499).length,
        under1500: added.filter((event) => event.ticketPrice >= 500 && event.ticketPrice <= 1499).length,
        premium: added.filter((event) => event.ticketPrice >= 1500 && event.ticketPrice <= 4999).length
    };
    if (added.length !== 50 || addedPriceCounts.free !== 10 || addedPriceCounts.under500 !== 20 || addedPriceCounts.under1500 !== 15 || addedPriceCounts.premium !== 5) throw new Error('Additional event pricing distribution is invalid');
    const statusCounts = {
        upcoming: allDemoEvents.filter((event) => event.seedKind === 'upcoming').length,
        sold_out: allDemoEvents.filter((event) => event.seedKind === 'sold_out').length,
        completed: allDemoEvents.filter((event) => event.seedKind === 'completed').length
    };
    if (statusCounts.upcoming !== 75 || statusCounts.sold_out !== 10 || statusCounts.completed !== 15) throw new Error('Initial event status distribution is invalid');
    const bookings = generateDemoBookings();
    const bookingStatuses = { confirmed: 0, pending: 0, cancelled: 0 };
    const reserved = new Map();
    const eventsById = new Map(allDemoEvents.map((event) => [event.demoId, event]));
    const usersById = new Set(demoUsers.map((user) => user.demoId));
    for (const booking of bookings) {
        const event = eventsById.get(booking.eventDemoId);
        if (!event || !usersById.has(booking.userDemoId)) throw new Error(`Broken demo booking reference: ${booking.demoId}`);
        if (!Number.isInteger(booking.quantity) || booking.quantity < 1 || booking.amount !== event.ticketPrice * booking.quantity) throw new Error(`Invalid demo booking amount or quantity: ${booking.demoId}`);
        if (booking.bookedAt >= event.date) throw new Error(`Booking is not before its event: ${booking.demoId}`);
        bookingStatuses[booking.status] += 1;
        if (booking.status === 'confirmed' || booking.status === 'pending') reserved.set(event.demoId, (reserved.get(event.demoId) || 0) + booking.quantity);
        if (event.seedKind === 'completed' && booking.status === 'pending') throw new Error('Completed event has a pending booking');
    }
    if (demoUsers.length !== 120 || bookings.length !== 500 || bookingStatuses.confirmed !== 350 || bookingStatuses.pending !== 100 || bookingStatuses.cancelled !== 50) throw new Error('Demo user/booking counts or status distribution are invalid');
    for (const event of allDemoEvents) {
        const occupied = reserved.get(event.demoId) || 0;
        if (occupied > event.totalSeats || event.totalSeats - occupied !== event.availableSeats) throw new Error(`Booking inventory is inconsistent for ${event.demoId}`);
    }
    return { events: allDemoEvents.length, categories: eventsByCategory.size, cities: cityCounts.size, users: demoUsers.length, bookings: bookings.length, statusCounts, bookingStatuses, originalPriceCounts, addedPriceCounts };
}

module.exports = { categories, cities, demoEvents, addedEvents, allDemoEvents, demoUsers, demoBookings, generateDemoBookings, dateAtOffset, validateDemoData };
